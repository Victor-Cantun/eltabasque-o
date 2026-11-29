<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Reservation extends Model
{
    protected $fillable = [
        'folio', 'branch_id', 'user_id', 'customer_name', 'customer_phone',
        'customer_city', 'reserved_at', 'estimated_delivery_date', 'total',
        'status', 'notes', 'cancelled_at', 'cancelled_by', 'cancellation_reason',
    ];

    protected $casts = [
        'reserved_at' => 'date:Y-m-d',
        'estimated_delivery_date' => 'date:Y-m-d',
        'total' => 'decimal:2',
        'cancelled_at' => 'datetime',
    ];

    protected $appends = ['paid_total', 'balance'];

    public function branch()
    {
        return $this->belongsTo(Branch::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function cancelledBy()
    {
        return $this->belongsTo(User::class, 'cancelled_by');
    }

    public function items()
    {
        return $this->hasMany(ReservationItem::class);
    }

    public function payments()
    {
        return $this->hasMany(ReservationPayment::class);
    }

    // Abonos menos devoluciones
    public function getPaidTotalAttribute(): float
    {
        return round((float) $this->payments->sum(
            fn ($p) => $p->type === 'refund' ? -(float) $p->amount : (float) $p->amount
        ), 2);
    }

    public function getBalanceAttribute(): float
    {
        return round((float) $this->total - $this->paid_total, 2);
    }
}
