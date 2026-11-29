import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    Banknote,
    Building2,
    Calendar,
    CreditCard,
    DollarSign,
    FileText,
    MapPin,
    Phone,
    Plus,
    Receipt,
    ShoppingBag,
    Trash2,
    User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Branch = { id: number; name: string; code: string };
type Props = { branches: Branch[]; selectedBranchId: number };

export default function Create({ branches, selectedBranchId }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        branch_id: String(selectedBranchId || (branches[0]?.id ?? '')),
        customer_name: '',
        customer_phone: '',
        customer_city: '',
        estimated_delivery_date: '',
        notes: '',
        items: [{ description: '', quantity: 1, unit_price: '' }],
        payment_amount: '',
        payment_method: 'cash',
        payment_reference: '',
    });

    const err = errors as Record<string, string>;

    const total = data.items.reduce(
        (sum, item) =>
            sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0),
        0
    );
    const abono = Number(data.payment_amount || 0);
    const balance = Math.max(0, total - abono);

    const setItem = (
        idx: number,
        field: 'description' | 'quantity' | 'unit_price',
        value: string | number
    ) => {
        setData(
            'items',
            data.items.map((it, i) => (i === idx ? { ...it, [field]: value } : it))
        );
    };

    const addItem = () => {
        setData('items', [
            ...data.items,
            { description: '', quantity: 1, unit_price: '' },
        ]);
    };

    const removeItem = (idx: number) => {
        if (data.items.length <= 1) return;
        setData(
            'items',
            data.items.filter((_, i) => i !== idx)
        );
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/reservations');
    };

    const formatCurrency = (val: number | string) =>
        new Intl.NumberFormat('es-MX', {
            style: 'currency',
            currency: 'MXN',
        }).format(Number(val) || 0);

    return (
        <>
            <Head title="Nuevo Apartado / Pedido" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6 max-w-7xl mx-auto w-full">
                {/* Header */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <Link
                            href="/reservations"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground mb-2"
                        >
                            <ArrowLeft className="size-3.5" />
                            Volver a apartados
                        </Link>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            Nuevo Apartado / Pedido
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Registra el pedido del cliente, lista de productos y anticipo inicial
                        </p>
                    </div>
                </div>

                <form onSubmit={submit} className="grid gap-6 lg:grid-cols-12">
                    {/* Left Section: Client & Products */}
                    <div className="flex flex-col gap-6 lg:col-span-8">
                        {/* Customer & Branch Information Card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs">
                            <div className="mb-4 flex items-center gap-2 border-b pb-3">
                                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <User className="size-4" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Datos del Cliente y Pedido
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Información de contacto y sucursal receptora
                                    </p>
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                {/* Sucursal */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <Building2 className="size-3.5 text-muted-foreground" />
                                        Sucursal <span className="text-destructive">*</span>
                                    </Label>
                                    <select
                                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                        value={data.branch_id}
                                        onChange={(e) =>
                                            setData('branch_id', e.target.value)
                                        }
                                    >
                                        {branches.map((b) => (
                                            <option key={b.id} value={b.id}>
                                                {b.name}
                                            </option>
                                        ))}
                                    </select>
                                    {err.branch_id && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.branch_id}
                                        </p>
                                    )}
                                </div>

                                {/* Fecha tentativa de entrega */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <Calendar className="size-3.5 text-muted-foreground" />
                                        Fecha tentativa de entrega
                                    </Label>
                                    <Input
                                        type="date"
                                        value={data.estimated_delivery_date}
                                        onChange={(e) =>
                                            setData(
                                                'estimated_delivery_date',
                                                e.target.value
                                            )
                                        }
                                    />
                                    {err.estimated_delivery_date && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.estimated_delivery_date}
                                        </p>
                                    )}
                                </div>

                                {/* Nombre del Cliente */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <User className="size-3.5 text-muted-foreground" />
                                        Nombre completo del cliente{' '}
                                        <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        placeholder="Ej. Carlos Mendoza"
                                        value={data.customer_name}
                                        onChange={(e) =>
                                            setData('customer_name', e.target.value)
                                        }
                                    />
                                    {err.customer_name && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.customer_name}
                                        </p>
                                    )}
                                </div>

                                {/* Celular */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <Phone className="size-3.5 text-muted-foreground" />
                                        Número de celular / WhatsApp{' '}
                                        <span className="text-destructive">*</span>
                                    </Label>
                                    <Input
                                        placeholder="Ej. 9931234567"
                                        value={data.customer_phone}
                                        onChange={(e) =>
                                            setData('customer_phone', e.target.value)
                                        }
                                    />
                                    {err.customer_phone && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.customer_phone}
                                        </p>
                                    )}
                                </div>

                                {/* Ciudad */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <MapPin className="size-3.5 text-muted-foreground" />
                                        Ciudad / Localidad
                                    </Label>
                                    <Input
                                        placeholder="Ej. Villahermosa, Tabasco"
                                        value={data.customer_city}
                                        onChange={(e) =>
                                            setData('customer_city', e.target.value)
                                        }
                                    />
                                    {err.customer_city && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.customer_city}
                                        </p>
                                    )}
                                </div>

                                {/* Notas / Observaciones */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <FileText className="size-3.5 text-muted-foreground" />
                                        Notas u observaciones
                                    </Label>
                                    <Input
                                        placeholder="Color, especificaciones o detalles del pedido..."
                                        value={data.notes}
                                        onChange={(e) =>
                                            setData('notes', e.target.value)
                                        }
                                    />
                                    {err.notes && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.notes}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Products / Items Card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs">
                            <div className="mb-4 flex items-center justify-between border-b pb-3">
                                <div className="flex items-center gap-2">
                                    <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                        <ShoppingBag className="size-4" />
                                    </div>
                                    <div>
                                        <h2 className="text-sm font-semibold text-foreground">
                                            Productos Solicitados
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            Piezas o refacciones que el cliente encarga
                                        </p>
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={addItem}
                                    className="gap-1.5 text-xs"
                                >
                                    <Plus className="size-3.5" />
                                    Agregar producto
                                </Button>
                            </div>

                            {err.items && (
                                <div className="mb-3 rounded-lg bg-destructive/10 p-2.5 text-xs text-destructive flex items-center gap-2">
                                    <AlertCircle className="size-4 shrink-0" />
                                    <span>{err.items}</span>
                                </div>
                            )}

                            <div className="flex flex-col gap-3">
                                {/* Desktop headers */}
                                <div className="hidden sm:grid sm:grid-cols-12 gap-3 text-xs font-medium text-muted-foreground uppercase px-1">
                                    <div className="sm:col-span-6">Descripción del Producto</div>
                                    <div className="sm:col-span-2 text-center">Cantidad</div>
                                    <div className="sm:col-span-2 text-right">Precio Unit. ($)</div>
                                    <div className="sm:col-span-2 text-right pr-8">Total</div>
                                </div>

                                {data.items.map((it, idx) => {
                                    const lineTotal =
                                        (Number(it.quantity) || 0) *
                                        (Number(it.unit_price) || 0);

                                    return (
                                        <div
                                            key={idx}
                                            className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 rounded-lg border bg-muted/20 p-3 sm:p-2.5 transition hover:bg-muted/40"
                                        >
                                            {/* Description */}
                                            <div className="sm:col-span-6">
                                                <Label className="sm:hidden mb-1 block text-xs text-muted-foreground">
                                                    Descripción
                                                </Label>
                                                <Input
                                                    placeholder="Nombre / código / especificación de la pieza"
                                                    value={it.description}
                                                    onChange={(e) =>
                                                        setItem(
                                                            idx,
                                                            'description',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                                {err[`items.${idx}.description`] && (
                                                    <p className="mt-1 text-xs text-destructive">
                                                        {err[`items.${idx}.description`]}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Quantity */}
                                            <div className="sm:col-span-2">
                                                <Label className="sm:hidden mb-1 block text-xs text-muted-foreground">
                                                    Cantidad
                                                </Label>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    className="text-center"
                                                    value={it.quantity}
                                                    onChange={(e) =>
                                                        setItem(
                                                            idx,
                                                            'quantity',
                                                            e.target.value
                                                        )
                                                    }
                                                />
                                                {err[`items.${idx}.quantity`] && (
                                                    <p className="mt-1 text-xs text-destructive">
                                                        {err[`items.${idx}.quantity`]}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Unit price */}
                                            <div className="sm:col-span-2">
                                                <Label className="sm:hidden mb-1 block text-xs text-muted-foreground">
                                                    Precio Unitario
                                                </Label>
                                                <div className="relative">
                                                    <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                                                        $
                                                    </span>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        placeholder="0.00"
                                                        className="pl-6 text-right"
                                                        value={it.unit_price}
                                                        onChange={(e) =>
                                                            setItem(
                                                                idx,
                                                                'unit_price',
                                                                e.target.value
                                                            )
                                                        }
                                                    />
                                                </div>
                                                {err[`items.${idx}.unit_price`] && (
                                                    <p className="mt-1 text-xs text-destructive">
                                                        {err[`items.${idx}.unit_price`]}
                                                    </p>
                                                )}
                                            </div>

                                            {/* Line total & remove action */}
                                            <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-0">
                                                <div className="text-right">
                                                    <span className="sm:hidden text-xs text-muted-foreground mr-2">
                                                        Total:
                                                    </span>
                                                    <span className="font-semibold text-sm text-foreground">
                                                        {formatCurrency(lineTotal)}
                                                    </span>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => removeItem(idx)}
                                                    disabled={data.items.length <= 1}
                                                    className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive disabled:opacity-30"
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                                <span>
                                    {data.items.length}{' '}
                                    {data.items.length === 1
                                        ? 'producto registrado'
                                        : 'productos registrados'}
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={addItem}
                                    className="gap-1 text-xs text-primary hover:text-primary"
                                >
                                    <Plus className="size-3.5" />
                                    Agregar otra línea
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Right Section: Payment, Summary & Actions (Sticky) */}
                    <div className="flex flex-col gap-6 lg:col-span-4">
                        {/* Anticipo Card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs">
                            <div className="mb-4 flex items-center gap-2 border-b pb-3">
                                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                    <CreditCard className="size-4" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Anticipo Inicial
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Monto entregado por el cliente
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-4">
                                {/* Monto */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <DollarSign className="size-3.5 text-muted-foreground" />
                                        Monto del anticipo ($)
                                    </Label>
                                    <div className="relative">
                                        <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                                            $
                                        </span>
                                        <Input
                                            type="number"
                                            min={0}
                                            step="0.01"
                                            placeholder="0.00"
                                            className="pl-6 text-sm font-semibold"
                                            value={data.payment_amount}
                                            onChange={(e) =>
                                                setData(
                                                    'payment_amount',
                                                    e.target.value
                                                )
                                            }
                                        />
                                    </div>
                                    {err.payment_amount && (
                                        <p className="mt-1 flex items-center gap-1 text-xs text-destructive">
                                            <AlertCircle className="size-3" />
                                            {err.payment_amount}
                                        </p>
                                    )}
                                </div>

                                {/* Método de Pago */}
                                <div>
                                    <Label className="mb-1.5 flex items-center gap-1.5 text-xs text-foreground">
                                        <Banknote className="size-3.5 text-muted-foreground" />
                                        Método de pago
                                    </Label>
                                    <div className="grid grid-cols-2 gap-2">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setData('payment_method', 'cash')
                                            }
                                            className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-medium transition ${
                                                data.payment_method === 'cash'
                                                    ? 'border-primary bg-primary/10 text-primary font-semibold'
                                                    : 'border-input bg-background hover:bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            <Banknote className="size-4" />
                                            Efectivo
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setData(
                                                    'payment_method',
                                                    'transfer'
                                                )
                                            }
                                            className={`flex items-center justify-center gap-2 rounded-lg border p-2.5 text-xs font-medium transition ${
                                                data.payment_method === 'transfer'
                                                    ? 'border-primary bg-primary/10 text-primary font-semibold'
                                                    : 'border-input bg-background hover:bg-muted text-muted-foreground'
                                            }`}
                                        >
                                            <CreditCard className="size-4" />
                                            Transferencia
                                        </button>
                                    </div>
                                </div>

                                {/* Referencia si es transferencia */}
                                <div>
                                    <Label className="mb-1.5 block text-xs text-muted-foreground">
                                        Referencia o folio de pago
                                    </Label>
                                    <Input
                                        placeholder="No. autorización o clave de rastreo"
                                        value={data.payment_reference}
                                        onChange={(e) =>
                                            setData(
                                                'payment_reference',
                                                e.target.value
                                            )
                                        }
                                    />
                                    {err.payment_reference && (
                                        <p className="mt-1 text-xs text-destructive">
                                            {err.payment_reference}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Order Summary & Submit Card */}
                        <div className="rounded-xl border bg-card p-5 shadow-xs sticky top-6">
                            <div className="mb-4 flex items-center gap-2 border-b pb-3">
                                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                    <Receipt className="size-4" />
                                </div>
                                <div>
                                    <h2 className="text-sm font-semibold text-foreground">
                                        Resumen de la Orden
                                    </h2>
                                    <p className="text-xs text-muted-foreground">
                                        Cálculo de importes y saldo
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col gap-3 text-sm">
                                <div className="flex items-center justify-between text-muted-foreground">
                                    <span>Total de productos:</span>
                                    <span className="font-medium text-foreground">
                                        {formatCurrency(total)}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                                    <span>Anticipo inicial:</span>
                                    <span className="font-semibold">
                                        - {formatCurrency(abono)}
                                    </span>
                                </div>
                                <div className="border-t pt-3 flex items-center justify-between text-base">
                                    <span className="font-semibold text-foreground">
                                        Saldo restante:
                                    </span>
                                    <span
                                        className={`font-bold text-lg ${
                                            balance > 0
                                                ? 'text-amber-600 dark:text-amber-400'
                                                : 'text-emerald-600 dark:text-emerald-400'
                                        }`}
                                    >
                                        {formatCurrency(balance)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-6 flex flex-col gap-2">
                                <Button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full h-11 font-semibold text-sm"
                                >
                                    {processing ? 'Guardando...' : 'Guardar Apartado'}
                                </Button>
                                <Link
                                    href="/reservations"
                                    className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-accent-foreground"
                                >
                                    Cancelar
                                </Link>
                            </div>
                        </div>
                    </div>
                </form>
            </div>
        </>
    );
}
