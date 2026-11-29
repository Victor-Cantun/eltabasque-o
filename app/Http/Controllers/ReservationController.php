<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Reservation;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ReservationController extends Controller
{
    /** null = admin (todas las sucursales) */
    private function allowedBranchIds(Request $request): ?array
    {
        $user = $request->user();

        if ($user->roles()->where('slug', 'administrator')->exists()) {
            return null;
        }

        $ids = $user->branches()->pluck('branches.id')->toArray();
        if (empty($ids) && $user->primaryBranch()->first()) {
            $ids = [$user->primaryBranch()->first()->id];
        }

        return $ids;
    }

    private function authorizeBranch(Request $request, Reservation $reservation): void
    {
        $ids = $this->allowedBranchIds($request);
        abort_if($ids !== null && ! in_array($reservation->branch_id, $ids), 403);
    }

    public function index(Request $request): Response
    {
        $ids = $this->allowedBranchIds($request);
        $status = $request->input('status');
        $search = $request->input('search');
        $customerName = $request->input('customer_name');
        $dateFrom = $request->input('date_from');
        $dateTo = $request->input('date_to');
        $branchId = $request->input('branch_id');

        $branches = Branch::query()
            ->where('active', true)
            ->when($ids !== null, fn ($q) => $q->whereIn('id', $ids))
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        $query = Reservation::query()
            ->when($ids !== null, fn ($q) => $q->whereIn('branch_id', $ids))
            ->when($branchId && ($ids === null || in_array((int) $branchId, $ids)), fn ($q) => $q->where('branch_id', $branchId))
            ->when($status, fn ($q) => $q->where('status', $status))
            ->when($customerName, fn ($q) => $q->where('customer_name', 'like', "%{$customerName}%"))
            ->when($dateFrom, fn ($q) => $q->whereDate('reserved_at', '>=', $dateFrom))
            ->when($dateTo, fn ($q) => $q->whereDate('reserved_at', '<=', $dateTo))
            ->when($search, function ($q, $search) {
                $q->where(function ($sub) use ($search) {
                    $sub->where('folio', 'like', "%{$search}%")
                        ->orWhere('customer_name', 'like', "%{$search}%")
                        ->orWhere('customer_phone', 'like', "%{$search}%");
                });
            });

        $baseFilteredQuery = clone $query;

        $activeQuery = (clone $baseFilteredQuery)->when(! $status, fn ($q) => $q->where('status', '!=', 'cancelled'));
        $totalOrders = (float) ($activeQuery->sum('total') ?? 0);

        $matchingReservationIds = (clone $activeQuery)->select('reservations.id');
        $totalPaid = (float) (DB::table('reservation_payments')
            ->whereIn('reservation_id', $matchingReservationIds)
            ->selectRaw("COALESCE(SUM(CASE WHEN type = 'refund' THEN -amount ELSE amount END), 0) as paid")
            ->value('paid') ?? 0);

        $totalBalance = max(0, round($totalOrders - $totalPaid, 2));

        $summary = [
            'total_reservations' => (clone $baseFilteredQuery)->count(),
            'pending_count' => (clone $baseFilteredQuery)->where('status', 'pending')->count(),
            'arrived_count' => (clone $baseFilteredQuery)->where('status', 'arrived')->count(),
            'delivered_count' => (clone $baseFilteredQuery)->where('status', 'delivered')->count(),
            'cancelled_count' => (clone $baseFilteredQuery)->where('status', 'cancelled')->count(),
            'total_orders' => $totalOrders,
            'total_paid' => $totalPaid,
            'total_balance' => $totalBalance,
            'total_amount' => $totalOrders,
        ];

        $reservations = $query
            ->with(['branch:id,name,code', 'payments'])
            ->latest('reserved_at')
            ->latest('id')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('reservations/index', [
            'reservations' => $reservations,
            'branches' => $branches,
            'summary' => $summary,
            'filters' => [
                'status' => $status,
                'search' => $search,
                'customer_name' => $customerName,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'branch_id' => $branchId ? (string) $branchId : '',
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $ids = $this->allowedBranchIds($request);

        $branches = Branch::query()
            ->where('active', true)
            ->when($ids !== null, fn ($q) => $q->whereIn('id', $ids))
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        $default = $request->user()->primaryBranch()->first()?->id ?? $branches->first()?->id;

        return Inertia::render('reservations/create', [
            'branches' => $branches,
            'selectedBranchId' => (int) $default,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $ids = $this->allowedBranchIds($request);

        $data = $request->validate([
            'branch_id' => ['required', 'exists:branches,id'],
            'customer_name' => ['required', 'string', 'max:150'],
            'customer_phone' => ['required', 'string', 'max:30'],
            'customer_city' => ['nullable', 'string', 'max:120'],
            'estimated_delivery_date' => ['nullable', 'date', 'after_or_equal:today'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
            'payment_amount' => ['nullable', 'numeric', 'min:0'],
            'payment_method' => ['required_with:payment_amount', Rule::in(['cash', 'transfer'])],
            'payment_reference' => ['nullable', 'string', 'max:255'],
        ]);

        abort_if($ids !== null && ! in_array((int) $data['branch_id'], $ids), 403);

        $total = collect($data['items'])->sum(fn ($i) => $i['quantity'] * $i['unit_price']);
        $abono = (float) ($data['payment_amount'] ?? 0);

        if ($abono > $total) {
            throw ValidationException::withMessages([
                'payment_amount' => 'El abono no puede ser mayor al total.',
            ]);
        }

        $reservation = DB::transaction(function () use ($data, $total, $abono, $request) {
            $count = Reservation::where('branch_id', $data['branch_id'])
                ->whereDate('created_at', now()->toDateString())
                ->count() + 1;

            $folio = sprintf('APA-%02d-%s-%04d', $data['branch_id'], now()->format('Ymd'), $count);

            $reservation = Reservation::create([
                'folio' => $folio,
                'branch_id' => $data['branch_id'],
                'user_id' => $request->user()->id,
                'customer_name' => $data['customer_name'],
                'customer_phone' => $data['customer_phone'],
                'customer_city' => $data['customer_city'] ?? null,
                'reserved_at' => now()->toDateString(),
                'estimated_delivery_date' => $data['estimated_delivery_date'] ?? null,
                'total' => $total,
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                $reservation->items()->create([
                    'description' => $item['description'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total' => $item['quantity'] * $item['unit_price'],
                ]);
            }

            if ($abono > 0) {
                $reservation->payments()->create([
                    'branch_id' => $reservation->branch_id,
                    'user_id' => $request->user()->id,
                    'type' => 'payment',
                    'method' => $data['payment_method'],
                    'amount' => $abono,
                    'reference' => $data['payment_reference'] ?? null,
                    'paid_at' => now(),
                ]);
            }

            return $reservation;
        });

        return redirect()->route('reservations.show', $reservation)
            ->with('success', "Apartado {$reservation->folio} registrado.");
    }

    public function show(Request $request, Reservation $reservation): Response
    {
        $this->authorizeBranch($request, $reservation);

        $reservation->load([
            'branch:id,name,code,address,phone',
            'user:id,name',
            'cancelledBy:id,name',
            'items',
            'payments.user:id,name',
        ]);

        return Inertia::render('reservations/show', ['reservation' => $reservation]);
    }

    public function addPayment(Request $request, Reservation $reservation): RedirectResponse
    {
        $this->authorizeBranch($request, $reservation);
        abort_if(in_array($reservation->status, ['cancelled', 'delivered']), 422, 'El apartado ya está cerrado.');

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', Rule::in(['cash', 'transfer'])],
            'reference' => ['nullable', 'string', 'max:255'],
        ]);

        $reservation->load('payments');

        if ((float) $data['amount'] > $reservation->balance) {
            throw ValidationException::withMessages([
                'amount' => "El abono excede el saldo pendiente ({$reservation->balance}).",
            ]);
        }

        $reservation->payments()->create([
            'branch_id' => $reservation->branch_id,
            'user_id' => $request->user()->id,
            'type' => 'payment',
            'method' => $data['method'],
            'amount' => $data['amount'],
            'reference' => $data['reference'] ?? null,
            'paid_at' => now(),
        ]);

        return back()->with('success', 'Abono registrado.');
    }

    public function refund(Request $request, Reservation $reservation): RedirectResponse
    {
        $this->authorizeBranch($request, $reservation);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', Rule::in(['cash', 'transfer'])],
            'reason' => ['required', 'string', 'min:5', 'max:255'],
        ]);

        $reservation->load('payments');

        if ((float) $data['amount'] > $reservation->paid_total) {
            throw ValidationException::withMessages([
                'amount' => "No puedes devolver más de lo abonado ({$reservation->paid_total}).",
            ]);
        }

        $reservation->payments()->create([
            'branch_id' => $reservation->branch_id,
            'user_id' => $request->user()->id,
            'type' => 'refund',
            'method' => $data['method'],
            'amount' => $data['amount'],
            'reason' => $data['reason'],
            'paid_at' => now(),
        ]);

        return back()->with('success', 'Devolución registrada.');
    }

    public function updateStatus(Request $request, Reservation $reservation): RedirectResponse
    {
        $this->authorizeBranch($request, $reservation);
        abort_if($reservation->status === 'cancelled', 422, 'El apartado está cancelado.');

        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'arrived', 'delivered'])],
        ]);

        $reservation->update($data);

        return back()->with('success', 'Estado actualizado.');
    }

    public function cancel(Request $request, Reservation $reservation): RedirectResponse
    {
        $this->authorizeBranch($request, $reservation);
        abort_if(in_array($reservation->status, ['cancelled', 'delivered']), 422, 'No se puede cancelar.');

        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:255']]);

        $reservation->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'cancelled_by' => $request->user()->id,
            'cancellation_reason' => $data['reason'],
        ]);

        return back()->with('success', 'Apartado cancelado. Registra la devolución si corresponde.');
    }
}
