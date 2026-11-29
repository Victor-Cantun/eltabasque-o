import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowLeft,
    Banknote,
    Building2,
    Calendar,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    FileText,
    History,
    MapPin,
    Package,
    PackageCheck,
    Phone,
    Plus,
    RotateCcw,
    Send,
    ShoppingBag,
    Store,
    Trash2,
    Truck,
    User,
    UserCheck,
    XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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
    notes: string | null;
    cancellation_reason: string | null;
    cancelled_at?: string | null;
    branch: {
        id: number;
        name: string;
        code?: string;
        address?: string;
        phone?: string;
    };
    user?: { id: number; name: string };
    cancelledBy?: { id: number; name: string } | null;
    items: {
        id: number;
        description: string;
        quantity: number;
        unit_price: string | number;
        total: string | number;
    }[];
    payments: {
        id: number;
        type: 'payment' | 'refund';
        method: string;
        amount: string | number;
        reference: string | null;
        reason: string | null;
        paid_at: string;
        user?: { id: number; name: string };
    }[];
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
        label: 'Entregado al cliente',
        badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        icon: CheckCircle2,
    },
    cancelled: {
        label: 'Apartado cancelado',
        badgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        icon: XCircle,
    },
};

const paymentMethodLabel: Record<string, string> = {
    cash: 'Efectivo',
    transfer: 'Transferencia',
};

export default function Show({ reservation: r }: { reservation: Reservation }) {
    const open = r.status !== 'cancelled' && r.status !== 'delivered';
    const isCancelled = r.status === 'cancelled';
    const isDelivered = r.status === 'delivered';

    const [activeTab, setActiveTab] = useState<'abono' | 'refund' | 'cancel'>(
        'abono'
    );

    // Form Abono
    const abono = useForm({
        amount: '',
        method: 'cash',
        reference: '',
    });

    // Form Refund
    const refund = useForm({
        amount: '',
        method: 'cash',
        reason: '',
    });

    // Form Cancel
    const cancel = useForm({
        reason: '',
    });

    const setStatus = (status: string) => {
        router.patch(
            `/reservations/${r.id}/status`,
            { status },
            { preserveScroll: true }
        );
    };

    const handleAbonoSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        abono.post(`/reservations/${r.id}/payments`, {
            preserveScroll: true,
            onSuccess: () => abono.reset(),
        });
    };

    const handleRefundSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (
            confirm(
                '¿Confirmas la devolución de dinero al cliente? Esta acción registrará la salida del fondo.'
            )
        ) {
            refund.post(`/reservations/${r.id}/refunds`, {
                preserveScroll: true,
                onSuccess: () => refund.reset(),
            });
        }
    };

    const handleCancelSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (
            confirm(
                '¿Estás seguro de cancelar este apartado? Esta acción no se puede deshacer.'
            )
        ) {
            cancel.post(`/reservations/${r.id}/cancel`, {
                preserveScroll: true,
            });
        }
    };

    const formatCurrency = (val: number | string) =>
        new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
        }).format(Number(val) || 0);

    const totalNum = Number(r.total) || 0;
    const paidNum = Number(r.paid_total) || 0;
    const balanceNum = Number(r.balance) || 0;
    const percentPaid =
        totalNum > 0 ? Math.min(100, Math.round((paidNum / totalNum) * 100)) : 0;

    const currentStatusConfig =
        statusConfig[r.status] ?? statusConfig.pending;
    const StatusIcon = currentStatusConfig.icon;

    return (
        <>
            <Head title={`Apartado ${r.folio}`} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 max-w-7xl mx-auto w-full">
                {/* Header & Quick Actions */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
                    <div>
                        <Link
                            href="/reservations"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground mb-2"
                        >
                            <ArrowLeft className="size-3.5" />
                            Volver a todos los apartados
                        </Link>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground">
                                {r.folio}
                            </h1>
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${currentStatusConfig.badgeClass}`}
                            >
                                <StatusIcon className="size-3.5" />
                                {currentStatusConfig.label}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground flex items-center gap-2">
                            <span>Registrado el {r.reserved_at}</span>
                            <span>•</span>
                            <span>Sucursal: {r.branch.name}</span>
                            {r.user && (
                                <>
                                    <span>•</span>
                                    <span>Atendido por: {r.user.name}</span>
                                </>
                            )}
                        </p>
                    </div>

                    {/* Quick State Transition Actions */}
                    {open && (
                        <div className="flex flex-wrap items-center gap-2">
                            {r.status === 'pending' && (
                                <Button
                                    variant="outline"
                                    onClick={() => setStatus('arrived')}
                                    className="gap-1.5 text-xs font-semibold border-sky-300 text-sky-700 hover:bg-sky-50 dark:border-sky-800 dark:text-sky-300 dark:hover:bg-sky-950/50"
                                >
                                    <PackageCheck className="size-4" />
                                    Marcar: Pieza en sucursal
                                </Button>
                            )}

                            {r.status === 'arrived' && (
                                <Button
                                    variant="outline"
                                    onClick={() => setStatus('pending')}
                                    className="gap-1.5 text-xs font-medium text-muted-foreground"
                                >
                                    <RotateCcw className="size-3.5" />
                                    Regresar a esperando
                                </Button>
                            )}

                            <Button
                                onClick={() => {
                                    if (balanceNum > 0) {
                                        if (
                                            !confirm(
                                                `El apartado aún tiene un saldo pendiente de ${formatCurrency(balanceNum)}. ¿Deseas marcarlo como entregado de todos modos?`
                                            )
                                        ) {
                                            return;
                                        }
                                    } else {
                                        if (
                                            !confirm(
                                                '¿Confirmas la entrega del apartado al cliente?'
                                            )
                                        ) {
                                            return;
                                        }
                                    }
                                    setStatus('delivered');
                                }}
                                className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                                <CheckCircle2 className="size-4" />
                                Marcar como entregado
                            </Button>
                        </div>
                    )}
                </div>

                {/* Cancellation Alert Banner */}
                {isCancelled && (
                    <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-destructive flex items-start gap-3">
                        <AlertCircle className="size-5 shrink-0 mt-0.5" />
                        <div className="text-sm">
                            <h4 className="font-semibold">
                                Apartado cancelado
                            </h4>
                            <p className="mt-0.5 text-xs">
                                <b>Motivo:</b>{' '}
                                {r.cancellation_reason ?? 'No especificado'}
                            </p>
                            {r.cancelledBy && (
                                <p className="mt-0.5 text-xs opacity-90">
                                    Cancelado por {r.cancelledBy.name}
                                </p>
                            )}
                        </div>
                    </div>
                )}

                {/* Financial KPI Banner */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border bg-card p-4 shadow-xs">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Total del apartado</span>
                            <DollarSign className="size-4 text-primary" />
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                            {formatCurrency(totalNum)}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {r.items.length}{' '}
                            {r.items.length === 1
                                ? 'artículo'
                                : 'artículos en total'}
                        </p>
                    </div>

                    <div className="rounded-xl border bg-card p-4 shadow-xs">
                        <div className="flex items-center justify-between text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            <span>Abonado neto</span>
                            <CreditCard className="size-4" />
                        </div>
                        <div className="mt-2 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(paidNum)}
                        </div>
                        {/* Mini progress bar */}
                        <div className="mt-2 flex items-center gap-2">
                            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                                <div
                                    className="h-full bg-emerald-500 rounded-full transition-all"
                                    style={{ width: `${percentPaid}%` }}
                                />
                            </div>
                            <span className="text-xs font-medium text-muted-foreground">
                                {percentPaid}%
                            </span>
                        </div>
                    </div>

                    <div className="rounded-xl border bg-card p-4 shadow-xs">
                        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                            <span>Saldo pendiente</span>
                            <Clock className="size-4 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div
                            className={`mt-2 text-2xl font-bold tracking-tight ${
                                balanceNum > 0 && !isCancelled
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-muted-foreground'
                            }`}
                        >
                            {formatCurrency(balanceNum)}
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                            {balanceNum === 0
                                ? 'Liquidado en su totalidad'
                                : isCancelled
                                  ? 'Cancelado'
                                  : 'Pendiente por cobrar'}
                        </p>
                    </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-12">
                    {/* Left Column: Details, Products & Movements */}
                    <div className="flex flex-col gap-6 lg:col-span-8">
                        {/* Customer Information Card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs">
                            <div className="mb-4 flex items-center gap-2 border-b pb-3">
                                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <User className="size-4" />
                                </div>
                                <h2 className="text-sm font-semibold text-foreground">
                                    Información del Cliente y Entrega
                                </h2>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2 text-sm">
                                <div>
                                    <span className="text-xs text-muted-foreground block mb-0.5">
                                        Nombre del Cliente
                                    </span>
                                    <span className="font-semibold text-foreground flex items-center gap-1.5">
                                        <User className="size-4 text-primary" />
                                        {r.customer_name}
                                    </span>
                                </div>

                                <div>
                                    <span className="text-xs text-muted-foreground block mb-0.5">
                                        Teléfono / Celular
                                    </span>
                                    <a
                                        href={`tel:${r.customer_phone}`}
                                        className="font-medium text-foreground hover:text-primary transition flex items-center gap-1.5"
                                    >
                                        <Phone className="size-4 text-primary" />
                                        {r.customer_phone}
                                    </a>
                                </div>

                                <div>
                                    <span className="text-xs text-muted-foreground block mb-0.5">
                                        Ciudad / Localidad
                                    </span>
                                    <span className="text-foreground flex items-center gap-1.5">
                                        <MapPin className="size-4 text-muted-foreground" />
                                        {r.customer_city ?? 'No especificada'}
                                    </span>
                                </div>

                                <div>
                                    <span className="text-xs text-muted-foreground block mb-0.5">
                                        Fecha tentativa de entrega
                                    </span>
                                    <span className="text-foreground flex items-center gap-1.5">
                                        <Calendar className="size-4 text-muted-foreground" />
                                        {r.estimated_delivery_date ?? 'No establecida'}
                                    </span>
                                </div>

                                {r.notes && (
                                    <div className="sm:col-span-2 rounded-lg bg-muted/40 p-3 text-xs border">
                                        <span className="font-semibold text-foreground block mb-1">
                                            Notas / Especificaciones:
                                        </span>
                                        <p className="text-muted-foreground whitespace-pre-line">
                                            {r.notes}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Products List Card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs">
                            <div className="mb-4 flex items-center justify-between border-b pb-3">
                                <div className="flex items-center gap-2">
                                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <ShoppingBag className="size-4" />
                                    </div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Productos Solicitados
                                    </h2>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    {r.items.length}{' '}
                                    {r.items.length === 1
                                        ? 'partida'
                                        : 'partidas'}
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b bg-muted/30 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        <tr>
                                            <th className="px-3 py-2.5">
                                                Descripción
                                            </th>
                                            <th className="px-3 py-2.5 text-center">
                                                Cant.
                                            </th>
                                            <th className="px-3 py-2.5 text-right">
                                                Precio Unit.
                                            </th>
                                            <th className="px-3 py-2.5 text-right">
                                                Importe
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {r.items.map((it) => (
                                            <tr
                                                key={it.id}
                                                className="hover:bg-muted/30 transition-colors"
                                            >
                                                <td className="px-3 py-3 font-medium text-foreground">
                                                    {it.description}
                                                </td>
                                                <td className="px-3 py-3 text-center text-muted-foreground font-mono">
                                                    {it.quantity}
                                                </td>
                                                <td className="px-3 py-3 text-right text-muted-foreground">
                                                    {formatCurrency(
                                                        it.unit_price
                                                    )}
                                                </td>
                                                <td className="px-3 py-3 text-right font-semibold text-foreground">
                                                    {formatCurrency(it.total)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot className="border-t bg-muted/20 text-xs font-medium">
                                        <tr>
                                            <td
                                                colSpan={3}
                                                className="px-3 py-2 text-right text-muted-foreground uppercase"
                                            >
                                                Subtotal / Total Pedido:
                                            </td>
                                            <td className="px-3 py-2 text-right font-bold text-sm text-foreground">
                                                {formatCurrency(totalNum)}
                                            </td>
                                        </tr>
                                        <tr>
                                            <td
                                                colSpan={3}
                                                className="px-3 py-1.5 text-right text-emerald-600 dark:text-emerald-400 uppercase"
                                            >
                                                Total Abonado Neto:
                                            </td>
                                            <td className="px-3 py-1.5 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                                                - {formatCurrency(paidNum)}
                                            </td>
                                        </tr>
                                        <tr className="border-t font-semibold">
                                            <td
                                                colSpan={3}
                                                className="px-3 py-2 text-right text-foreground uppercase"
                                            >
                                                Saldo Restante:
                                            </td>
                                            <td
                                                className={`px-3 py-2 text-right font-bold text-sm ${
                                                    balanceNum > 0
                                                        ? 'text-amber-600 dark:text-amber-400'
                                                        : 'text-foreground'
                                                }`}
                                            >
                                                {formatCurrency(balanceNum)}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>

                        {/* Money Movements / Payment History */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs">
                            <div className="mb-4 flex items-center justify-between border-b pb-3">
                                <div className="flex items-center gap-2">
                                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <History className="size-4" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground">
                                            Movimientos de Dinero
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            Historial de anticipos, abonos y devoluciones registradas
                                        </p>
                                    </div>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                    {r.payments.length}{' '}
                                    {r.payments.length === 1
                                        ? 'movimiento'
                                        : 'movimientos'}
                                </span>
                            </div>

                            {r.payments.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    Sin movimientos de dinero registrados aún.
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="border-b bg-muted/30 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                            <tr>
                                                <th className="px-3 py-2.5">
                                                    Fecha y Hora
                                                </th>
                                                <th className="px-3 py-2.5">
                                                    Tipo
                                                </th>
                                                <th className="px-3 py-2.5">
                                                    Método
                                                </th>
                                                <th className="px-3 py-2.5">
                                                    Referencia / Detalle
                                                </th>
                                                <th className="px-3 py-2.5">
                                                    Registrado por
                                                </th>
                                                <th className="px-3 py-2.5 text-right">
                                                    Monto
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border">
                                            {r.payments.map((p) => {
                                                const isRefund =
                                                    p.type === 'refund';
                                                return (
                                                    <tr
                                                        key={p.id}
                                                        className="hover:bg-muted/30 transition-colors text-xs"
                                                    >
                                                        <td className="px-3 py-3 text-muted-foreground">
                                                            {new Date(
                                                                p.paid_at
                                                            ).toLocaleString(
                                                                'es-MX',
                                                                {
                                                                    dateStyle:
                                                                        'medium',
                                                                    timeStyle:
                                                                        'short',
                                                                }
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-3">
                                                            {isRefund ? (
                                                                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 font-semibold text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400">
                                                                    <RotateCcw className="size-3" />
                                                                    Devolución
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                                    <Plus className="size-3" />
                                                                    Abono
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-3 font-medium text-foreground">
                                                            {paymentMethodLabel[
                                                                p.method
                                                            ] ?? p.method}
                                                        </td>
                                                        <td className="px-3 py-3 text-muted-foreground">
                                                            {p.reason ??
                                                                p.reference ??
                                                                '—'}
                                                        </td>
                                                        <td className="px-3 py-3 text-muted-foreground">
                                                            {p.user?.name ??
                                                                '—'}
                                                        </td>
                                                        <td
                                                            className={`px-3 py-3 text-right font-semibold text-sm ${
                                                                isRefund
                                                                    ? 'text-rose-600 dark:text-rose-400'
                                                                    : 'text-emerald-600 dark:text-emerald-400'
                                                            }`}
                                                        >
                                                            {isRefund ? '-' : ''}
                                                            {formatCurrency(
                                                                p.amount
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Actions (Abono, Devolución, Cancelación) */}
                    <div className="flex flex-col gap-6 lg:col-span-4">
                        {/* Transaction tabs card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs sticky top-6">
                            <div className="mb-4 flex items-center justify-between border-b pb-3">
                                <h3 className="text-sm font-semibold text-foreground">
                                    Operaciones Financieras
                                </h3>
                                <Badge variant="outline" className="text-xs">
                                    {open ? 'Apartado Activo' : 'Cerrado'}
                                </Badge>
                            </div>

                            {/* Tabs Navigation */}
                            <div className="flex rounded-lg border bg-muted/40 p-1 mb-5">
                                {open && balanceNum > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('abono')}
                                        className={`flex-1 rounded-md py-1.5 text-xs font-medium transition ${
                                            activeTab === 'abono'
                                                ? 'bg-background text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Abonar
                                    </button>
                                )}

                                {paidNum > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('refund')}
                                        className={`flex-1 rounded-md py-1.5 text-xs font-medium transition ${
                                            activeTab === 'refund'
                                                ? 'bg-background text-rose-600 shadow-xs font-semibold'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Devolución
                                    </button>
                                )}

                                {open && (
                                    <button
                                        type="button"
                                        onClick={() => setActiveTab('cancel')}
                                        className={`flex-1 rounded-md py-1.5 text-xs font-medium transition ${
                                            activeTab === 'cancel'
                                                ? 'bg-background text-destructive shadow-xs font-semibold'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Cancelar
                                    </button>
                                )}
                            </div>

                            {/* Tab 1: Registrar Abono */}
                            {open && balanceNum > 0 && activeTab === 'abono' && (
                                <form
                                    onSubmit={handleAbonoSubmit}
                                    className="flex flex-col gap-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-medium text-foreground">
                                            Registrar nuevo abono
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                abono.setData(
                                                    'amount',
                                                    String(balanceNum)
                                                )
                                            }
                                            className="text-xs font-semibold text-primary hover:underline"
                                        >
                                            Liquidar todo ({formatCurrency(balanceNum)})
                                        </button>
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Monto a abonar ($)
                                        </Label>
                                        <div className="relative">
                                            <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                                                $
                                            </span>
                                            <Input
                                                type="number"
                                                min={0.01}
                                                max={balanceNum}
                                                step="0.01"
                                                placeholder="0.00"
                                                className="pl-6 text-sm font-semibold"
                                                value={abono.data.amount}
                                                onChange={(e) =>
                                                    abono.setData(
                                                        'amount',
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>
                                        {abono.errors.amount && (
                                            <p className="mt-1 text-xs text-destructive">
                                                {abono.errors.amount}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Método de pago
                                        </Label>
                                        <select
                                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                            value={abono.data.method}
                                            onChange={(e) =>
                                                abono.setData(
                                                    'method',
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="cash">Efectivo</option>
                                            <option value="transfer">
                                                Transferencia
                                            </option>
                                        </select>
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Referencia / Folio (opcional)
                                        </Label>
                                        <Input
                                            placeholder="Ej. No. autorización"
                                            value={abono.data.reference}
                                            onChange={(e) =>
                                                abono.setData(
                                                    'reference',
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={abono.processing}
                                        className="w-full mt-2"
                                    >
                                        {abono.processing
                                            ? 'Registrando...'
                                            : 'Registrar Abono'}
                                    </Button>
                                </form>
                            )}

                            {/* Tab 2: Registrar Devolución */}
                            {paidNum > 0 && activeTab === 'refund' && (
                                <form
                                    onSubmit={handleRefundSubmit}
                                    className="flex flex-col gap-4"
                                >
                                    <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                                        Monto máximo disponible a devolver:{' '}
                                        <b>{formatCurrency(paidNum)}</b>
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Monto a devolver ($)
                                        </Label>
                                        <div className="relative">
                                            <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                                                $
                                            </span>
                                            <Input
                                                type="number"
                                                min={0.01}
                                                max={paidNum}
                                                step="0.01"
                                                placeholder="0.00"
                                                className="pl-6 text-sm font-semibold"
                                                value={refund.data.amount}
                                                onChange={(e) =>
                                                    refund.setData(
                                                        'amount',
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>
                                        {refund.errors.amount && (
                                            <p className="mt-1 text-xs text-destructive">
                                                {refund.errors.amount}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Método de devolución
                                        </Label>
                                        <select
                                            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                            value={refund.data.method}
                                            onChange={(e) =>
                                                refund.setData(
                                                    'method',
                                                    e.target.value
                                                )
                                            }
                                        >
                                            <option value="cash">Efectivo</option>
                                            <option value="transfer">
                                                Transferencia
                                            </option>
                                        </select>
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Motivo de devolución *
                                        </Label>
                                        <Input
                                            placeholder="Ej. Pieza no disponible por proveedor"
                                            value={refund.data.reason}
                                            onChange={(e) =>
                                                refund.setData(
                                                    'reason',
                                                    e.target.value
                                                )
                                            }
                                        />
                                        {refund.errors.reason && (
                                            <p className="mt-1 text-xs text-destructive">
                                                {refund.errors.reason}
                                            </p>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={refund.processing}
                                        className="w-full mt-2"
                                    >
                                        {refund.processing
                                            ? 'Procesando...'
                                            : 'Emitir Devolución'}
                                    </Button>
                                </form>
                            )}

                            {/* Tab 3: Cancelar Apartado */}
                            {open && activeTab === 'cancel' && (
                                <form
                                    onSubmit={handleCancelSubmit}
                                    className="flex flex-col gap-4"
                                >
                                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                                        Al cancelar el apartado, no se podrán realizar más abonos. Si el cliente tiene saldo a favor ({formatCurrency(paidNum)}), podrás registrar la devolución correspondiente en la pestaña Devolución.
                                    </div>

                                    <div>
                                        <Label className="mb-1 block text-xs text-muted-foreground">
                                            Motivo de la cancelación *
                                        </Label>
                                        <textarea
                                            rows={3}
                                            className="w-full rounded-md border border-input bg-background p-2.5 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                            placeholder="Detalla la razón por la que se cancela el apartado..."
                                            value={cancel.data.reason}
                                            onChange={(e) =>
                                                cancel.setData(
                                                    'reason',
                                                    e.target.value
                                                )
                                            }
                                        />
                                        {cancel.errors.reason && (
                                            <p className="mt-1 text-xs text-destructive">
                                                {cancel.errors.reason}
                                            </p>
                                        )}
                                    </div>

                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={cancel.processing}
                                        className="w-full mt-2"
                                    >
                                        {cancel.processing
                                            ? 'Cancelando...'
                                            : 'Confirmar Cancelación'}
                                    </Button>
                                </form>
                            )}

                            {/* Inactive state info if closed */}
                            {!open && (
                                <div className="text-center py-4 text-xs text-muted-foreground">
                                    Este apartado se encuentra{' '}
                                    <b className="text-foreground">
                                        {isDelivered
                                            ? 'entregado y finalizado'
                                            : 'cancelado'}
                                    </b>
                                    .
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
