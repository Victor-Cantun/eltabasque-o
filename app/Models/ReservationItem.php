<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReservationItem extends Model
{
    protected $fillable = ['reservation_id', 'description', 'quantity', 'unit_price', 'total'];

    protected $casts = ['unit_price' => 'decimal:2', 'total' => 'decimal:2'];

    public function reservation()
    {
        return $this->belongsTo(Reservation::class);
    }
}
