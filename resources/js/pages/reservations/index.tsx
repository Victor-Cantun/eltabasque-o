import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import {
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    Eye,
    Filter,
    Package,
    PackageCheck,
    Plus,
    Receipt,
    RotateCcw,
    Search,
    ShoppingBag,
    Store,
    User,
    Wallet,
    X,
    XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type Branch = {
    id: number;
    name: string;
    code: string;
};

type Reservation = {
    id: number;
    folio: string;
    customer_name: string;
    customer_phone: string;
    customer_city: string | null;
    reserved_at: string;
    estimated_delivery_date: string | null;
    total: string | number;
    paid_total: number;
    balance: number;
    status: 'pending' | 'arrived' | 'delivered' | 'cancelled';
    branch: { id: number; name: string; code?: string };
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type Props = {
    reservations: {
        data: Reservation[];
        current_page: number;
        last_page: number;
        total: number;
        from: number | null;
        to: number | null;
        links: PaginationLink[];
    };
    branches?: Branch[];
    summary?: {
        total_reservations: number;
        pending_count: number;
        arrived_count: number;
        delivered_count: number;
        cancelled_count: number;
        total_orders?: number;
        total_paid?: number;
        total_balance?: number;
        total_amount?: number;
    };
    filters: {
        status?: string;
        search?: string;
        customer_name?: string;
        date_from?: string;
        date_to?: string;
        branch_id?: string;
    };
};

const statusConfig: Record<
    string,
    { label: string; badgeClass: string; icon: typeof Clock }
> = {
    pending: {
        label: 'Esperando pieza',
        badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        icon: Clock,
    },
    arrived: {
        label: 'Pieza en sucursal',
        badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        icon: PackageCheck,
    },
    delivered: {
        label: 'Entregado',
        badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        icon: CheckCircle2,
    },
    cancelled: {
        label: 'Cancelado',
        badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        icon: XCircle,
    },
};

export default function Index({
    reservations,
    branches = [],
    summary,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [customerName, setCustomerName] = useState(filters.customer_name ?? '');
    const [status, setStatus] = useState(filters.status ?? '');
    const [branchId, setBranchId] = useState(filters.branch_id ?? '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ?? '');
    const [dateTo, setDateTo] = useState(filters.date_to ?? '');

    const isInitialMount = useRef(true);

    const applyFilters = (overrides?: Partial<typeof filters>) => {
        const nextFilters = {
            search: overrides?.search !== undefined ? overrides.search : search,
            customer_name:
                overrides?.customer_name !== undefined
                    ? overrides.customer_name
                    : customerName,
            status: overrides?.status !== undefined ? overrides.status : status,
            branch_id:
                overrides?.branch_id !== undefined
                    ? overrides.branch_id
                    : branchId,
            date_from:
                overrides?.date_from !== undefined
                    ? overrides.date_from
                    : dateFrom,
            date_to:
                overrides?.date_to !== undefined ? overrides.date_to : dateTo,
        };

        router.get(
            '/reservations',
            {
                search: nextFilters.search || undefined,
                customer_name: nextFilters.customer_name || undefined,
                status: nextFilters.status || undefined,
                branch_id: nextFilters.branch_id || undefined,
                date_from: nextFilters.date_from || undefined,
                date_to: nextFilters.date_to || undefined,
            },
            { preserveState: true, preserveScroll: true }
        );
    };

    // Debounce for text inputs (search and customerName)
    useEffect(() => {
        if (isInitialMount.current) {
            isInitialMount.current = false;
            return;
        }

        const timer = setTimeout(() => {
            applyFilters();
        }, 400);

        return () => clearTimeout(timer);
    }, [search, customerName]);

    // Sync external props updates
    useEffect(() => {
        setSearch(filters.search ?? '');
        setCustomerName(filters.customer_name ?? '');
        setStatus(filters.status ?? '');
        setBranchId(filters.branch_id ?? '');
        setDateFrom(filters.date_from ?? '');
        setDateTo(filters.date_to ?? '');
    }, [
        filters.search,
        filters.customer_name,
        filters.status,
        filters.branch_id,
        filters.date_from,
        filters.date_to,
    ]);

    const handleClearFilters = () => {
        setSearch('');
        setCustomerName('');
        setStatus('');
        setBranchId('');
        setDateFrom('');
        setDateTo('');
        router.get('/reservations');
    };

    const hasActiveFilters = Boolean(
        search || customerName || status || branchId || dateFrom || dateTo
    );

    const formatCurrency = (val: number | string) =>
        new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
        }).format(Number(val) || 0);

    return (
        <>
            <Head title="Apartados y Pedidos" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h1 className="text-2xl font-bold tracking-tight">
                                Apartados / Pedidos
                            </h1>
                            <Badge
                                variant="outline"
                                className="font-semibold text-xs"
                            >
                                {reservations.total}{' '}
                                {reservations.total === 1
                                    ? 'apartado'
                                    : 'apartados'}
                            </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                            Gestión y seguimiento de productos bajo pedido con anticipos y entregas
                        </p>
                    </div>

                    <Link
                        href="/reservations/create"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                        <Plus className="size-4" />
                        Nuevo apartado
                    </Link>
                </div>

                {/* Financial Summary Cards */}
                {summary && (
                    <div className="flex flex-col gap-3">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            {/* Total en Pedidos */}
                            <div className="rounded-xl border bg-card p-5 shadow-xs transition hover:shadow-sm">
                                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                                    <span>Total en Pedidos</span>
                                    <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <ShoppingBag className="size-4.5" />
                                    </div>
                                </div>
                                <div className="mt-3 text-2xl font-bold tracking-tight text-foreground">
                                    {formatCurrency(
                                        summary.total_orders ??
                                            summary.total_amount ??
                                            0
                                    )}
                                </div>
                                <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground">
                                    <span>
                                        {summary.total_reservations}{' '}
                                        {summary.total_reservations === 1
                                            ? 'apartado'
                                            : 'apartados'}{' '}
                                        filtrados
                                    </span>
                                    {hasActiveFilters && (
                                        <span className="text-[11px] font-medium text-primary">
                                            (Filtros activos)
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Total Abonado */}
                            <div className="rounded-xl border bg-card p-5 shadow-xs transition hover:shadow-sm">
                                <div className="flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                    <span>Total Abonado</span>
                                    <div className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                        <CreditCard className="size-4.5" />
                                    </div>
                                </div>
                                <div className="mt-3 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                                    {formatCurrency(summary.total_paid ?? 0)}
                                </div>
                                <div className="mt-1 flex items-center gap-2">
                                    <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                                        <div
                                            className="h-full bg-emerald-500 rounded-full transition-all"
                                            style={{
                                                width: `${
                                                    (summary.total_orders ?? 0) > 0
                                                        ? Math.min(
                                                              100,
                                                              Math.round(
                                                                  ((summary.total_paid ?? 0) /
                                                                      (summary.total_orders ?? 1)) *
                                                                      100
                                                              )
                                                          )
                                                        : 0
                                                }%`,
                                            }}
                                        />
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                        {((summary.total_orders ?? 0) > 0
                                            ? Math.min(
                                                  100,
                                                  Math.round(
                                                      ((summary.total_paid ?? 0) /
                                                          (summary.total_orders ?? 1)) *
                                                          100
                                                  )
                                              )
                                            : 0)}
                                        % del total cubierto
                                    </span>
                                </div>
                            </div>

                            {/* Total en Saldo Pendiente */}
                            <div className="rounded-xl border bg-card p-5 shadow-xs transition hover:shadow-sm">
                                <div className="flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
                                    <span>Saldo Pendiente</span>
                                    <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                        <Clock className="size-4.5" />
                                    </div>
                                </div>
                                <div
                                    className={`mt-3 text-2xl font-bold tracking-tight ${
                                        (summary.total_balance ?? 0) > 0
                                            ? 'text-amber-600 dark:text-amber-400'
                                            : 'text-muted-foreground'
                                    }`}
                                >
                                    {formatCurrency(
                                        summary.total_balance ?? 0
                                    )}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {(summary.total_balance ?? 0) > 0
                                        ? 'Por cobrar al momento de entrega'
                                        : 'Sin saldo pendiente de cobro'}
                                </p>
                            </div>
                        </div>

                        {/* Quick Status Count Badges */}
                        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                            <span className="font-semibold text-foreground mr-1">
                                Estados:
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setStatus('pending');
                                    applyFilters({ status: 'pending' });
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium transition ${
                                    status === 'pending'
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 font-semibold'
                                        : 'hover:bg-muted text-muted-foreground'
                                }`}
                            >
                                <Clock className="size-3 text-amber-600 dark:text-amber-400" />
                                <span>Esperando pieza:</span>
                                <b className="text-foreground">
                                    {summary.pending_count}
                                </b>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setStatus('arrived');
                                    applyFilters({ status: 'arrived' });
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium transition ${
                                    status === 'arrived'
                                        ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 font-semibold'
                                        : 'hover:bg-muted text-muted-foreground'
                                }`}
                            >
                                <PackageCheck className="size-3 text-sky-600 dark:text-sky-400" />
                                <span>Pieza en sucursal:</span>
                                <b className="text-foreground">
                                    {summary.arrived_count}
                                </b>
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setStatus('delivered');
                                    applyFilters({ status: 'delivered' });
                                }}
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium transition ${
                                    status === 'delivered'
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 font-semibold'
                                        : 'hover:bg-muted text-muted-foreground'
                                }`}
                            >
                                <CheckCircle2 className="size-3 text-emerald-600 dark:text-emerald-400" />
                                <span>Entregados:</span>
                                <b className="text-foreground">
                                    {summary.delivered_count}
                                </b>
                            </button>

                            {summary.cancelled_count > 0 && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStatus('cancelled');
                                        applyFilters({ status: 'cancelled' });
                                    }}
                                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium transition ${
                                        status === 'cancelled'
                                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 font-semibold'
                                            : 'hover:bg-muted text-muted-foreground'
                                    }`}
                                >
                                    <XCircle className="size-3 text-rose-600 dark:text-rose-400" />
                                    <span>Cancelados:</span>
                                    <b className="text-foreground">
                                        {summary.cancelled_count}
                                    </b>
                                </button>
                            )}

                            {status && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setStatus('');
                                        applyFilters({ status: '' });
                                    }}
                                    className="ml-auto text-xs text-primary hover:underline font-medium"
                                >
                                    Ver todos los estados
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Filter Toolbar */}
                <div className="rounded-xl border bg-card p-4 shadow-xs">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <Filter className="size-4 text-primary" />
                            <span>Filtros de búsqueda</span>
                        </div>
                        {hasActiveFilters && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={handleClearFilters}
                                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                            >
                                <RotateCcw className="size-3.5" />
                                Limpiar filtros
                            </Button>
                        )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                        {/* Search general (Folio / Celular) */}
                        <div className="relative">
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Folio o Celular
                            </label>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Buscar folio o tel..."
                                    className="pl-8 text-sm"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearch('');
                                            applyFilters({ search: '' });
                                        }}
                                        className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="size-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Customer Name Filter */}
                        <div className="relative">
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Nombre del Cliente
                            </label>
                            <div className="relative">
                                <User className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                                <Input
                                    value={customerName}
                                    onChange={(e) =>
                                        setCustomerName(e.target.value)
                                    }
                                    placeholder="Ej. Juan Pérez"
                                    className="pl-8 text-sm"
                                />
                                {customerName && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCustomerName('');
                                            applyFilters({ customer_name: '' });
                                        }}
                                        className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                                    >
                                        <X className="size-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Date From */}
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Desde (Fecha)
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-2.5 top-2.5 size-4 text-muted-foreground pointer-events-none" />
                                <Input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => {
                                        setDateFrom(e.target.value);
                                        applyFilters({
                                            date_from: e.target.value,
                                        });
                                    }}
                                    className="pl-8 text-sm"
                                />
                            </div>
                        </div>

                        {/* Date To */}
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Hasta (Fecha)
                            </label>
                            <div className="relative">
                                <Calendar className="absolute left-2.5 top-2.5 size-4 text-muted-foreground pointer-events-none" />
                                <Input
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => {
                                        setDateTo(e.target.value);
                                        applyFilters({
                                            date_to: e.target.value,
                                        });
                                    }}
                                    className="pl-8 text-sm"
                                />
                            </div>
                        </div>

                        {/* Status Filter */}
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Estado
                            </label>
                            <select
                                value={status}
                                onChange={(e) => {
                                    setStatus(e.target.value);
                                    applyFilters({ status: e.target.value });
                                }}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                            >
                                <option value="">Todos los estados</option>
                                <option value="pending">Esperando pieza</option>
                                <option value="arrived">Pieza en sucursal</option>
                                <option value="delivered">Entregado</option>
                                <option value="cancelled">Cancelado</option>
                            </select>
                        </div>

                        {/* Branch Filter */}
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                                Sucursal
                            </label>
                            <div className="relative">
                                <select
                                    value={branchId}
                                    onChange={(e) => {
                                        setBranchId(e.target.value);
                                        applyFilters({
                                            branch_id: e.target.value,
                                        });
                                    }}
                                    disabled={branches.length <= 1}
                                    className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-60"
                                >
                                    <option value="">Todas las sucursales</option>
                                    {branches.map((b) => (
                                        <option key={b.id} value={b.id}>
                                            {b.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Table Container */}
                <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b bg-muted/50 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                <tr>
                                    <th className="px-4 py-3.5">Folio</th>
                                    <th className="px-4 py-3.5">Cliente</th>
                                    <th className="px-4 py-3.5">Sucursal</th>
                                    <th className="px-4 py-3.5">Fecha / Entrega</th>
                                    <th className="px-4 py-3.5 text-right">Total</th>
                                    <th className="px-4 py-3.5 text-right">Abonado</th>
                                    <th className="px-4 py-3.5 text-right">Saldo</th>
                                    <th className="px-4 py-3.5 text-center">Estado</th>
                                    <th className="px-4 py-3.5 text-right">Acción</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {reservations.data.map((r) => {
                                    const cfg =
                                        statusConfig[r.status] ??
                                        statusConfig.pending;
                                    const StatusIcon = cfg.icon;
                                    const hasBalance =
                                        Number(r.balance) > 0 &&
                                        r.status !== 'cancelled';

                                    return (
                                        <tr
                                            key={r.id}
                                            className="transition-colors hover:bg-muted/40"
                                        >
                                            <td className="px-4 py-3.5">
                                                <Link
                                                    href={`/reservations/${r.id}`}
                                                    className="font-mono text-xs font-semibold text-primary hover:underline"
                                                >
                                                    {r.folio}
                                                </Link>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <div className="font-medium text-foreground">
                                                    {r.customer_name}
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span>{r.customer_phone}</span>
                                                    {r.customer_city && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{r.customer_city}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs text-muted-foreground">
                                                <span className="inline-flex items-center gap-1">
                                                    <Store className="size-3 text-muted-foreground" />
                                                    {r.branch.name}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs">
                                                <div className="text-foreground">
                                                    {r.reserved_at}
                                                </div>
                                                <div className="text-muted-foreground">
                                                    {r.estimated_delivery_date
                                                        ? `Entrega: ${r.estimated_delivery_date}`
                                                        : 'Sin fecha tentativa'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 text-right font-medium">
                                                {formatCurrency(r.total)}
                                            </td>
                                            <td className="px-4 py-3.5 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                                                {formatCurrency(r.paid_total)}
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <span
                                                    className={`font-semibold ${
                                                        hasBalance
                                                            ? 'text-amber-600 dark:text-amber-400'
                                                            : 'text-muted-foreground'
                                                    }`}
                                                >
                                                    {formatCurrency(r.balance)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-center">
                                                <span
                                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.badgeClass}`}
                                                >
                                                    <StatusIcon className="size-3" />
                                                    {cfg.label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-right">
                                                <Link
                                                    href={`/reservations/${r.id}`}
                                                    className="inline-flex items-center gap-1 rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium shadow-xs transition hover:bg-accent hover:text-accent-foreground"
                                                >
                                                    <Eye className="size-3.5" />
                                                    Ver
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}

                                {reservations.data.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={9}
                                            className="px-4 py-16 text-center"
                                        >
                                            <div className="mx-auto flex max-w-sm flex-col items-center justify-center">
                                                <div className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
                                                    <Package className="size-6" />
                                                </div>
                                                <h3 className="text-base font-semibold text-foreground">
                                                    No se encontraron apartados
                                                </h3>
                                                <p className="mt-1 text-xs text-muted-foreground">
                                                    {hasActiveFilters
                                                        ? 'Intenta ajustar o limpiar los filtros para ver más resultados.'
                                                        : 'Aún no se han registrado apartados en el sistema.'}
                                                </p>
                                                {hasActiveFilters ? (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={handleClearFilters}
                                                        className="mt-4 gap-1.5 text-xs"
                                                    >
                                                        <RotateCcw className="size-3.5" />
                                                        Limpiar filtros
                                                    </Button>
                                                ) : (
                                                    <Link
                                                        href="/reservations/create"
                                                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-sm"
                                                    >
                                                        <Plus className="size-3.5" />
                                                        Crear primer apartado
                                                    </Link>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {reservations.total > 0 && (
                        <div className="flex flex-col items-center justify-between gap-3 border-t px-4 py-3 sm:flex-row">
                            <p className="text-xs text-muted-foreground">
                                Mostrando{' '}
                                <span className="font-medium text-foreground">
                                    {reservations.from ?? 0}
                                </span>{' '}
                                a{' '}
                                <span className="font-medium text-foreground">
                                    {reservations.to ?? 0}
                                </span>{' '}
                                de{' '}
                                <span className="font-medium text-foreground">
                                    {reservations.total}
                                </span>{' '}
                                apartados
                            </p>

                            {reservations.links.length > 3 && (
                                <div className="flex flex-wrap items-center gap-1">
                                    {reservations.links.map((link, idx) => (
                                        <button
                                            key={idx}
                                            disabled={!link.url}
                                            onClick={() =>
                                                link.url &&
                                                router.get(
                                                    link.url,
                                                    {},
                                                    {
                                                        preserveState: true,
                                                        preserveScroll: true,
                                                    }
                                                )
                                            }
                                            dangerouslySetInnerHTML={{
                                                __html: link.label,
                                            }}
                                            className={`rounded-md border px-3 py-1 text-xs transition ${
                                                link.active
                                                    ? 'bg-primary font-semibold text-primary-foreground border-primary'
                                                    : 'bg-background hover:bg-muted text-foreground'
                                            } ${!link.url ? 'pointer-events-none opacity-40' : ''}`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
