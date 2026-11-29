<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Solo AGREGA tablas nuevas. No toca sales, payments ni inventarios.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('reservations', function (Blueprint $table) {
            $table->id();
            $table->string('folio')->unique();
            $table->foreignId('branch_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('customer_name');
            $table->string('customer_phone', 30);
            $table->string('customer_city')->nullable();
            $table->date('reserved_at');
            $table->date('estimated_delivery_date')->nullable();
            $table->decimal('total', 12, 2)->default(0);
            // pending (esperando pieza) | arrived (llegó) | delivered | cancelled
            $table->string('status', 20)->default('pending');
            $table->text('notes')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->foreignId('cancelled_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('cancellation_reason')->nullable();
            $table->timestamps();

            $table->index(['branch_id', 'status']);
        });

        Schema::create('reservation_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reservation_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->unsignedInteger('quantity')->default(1);
            $table->decimal('unit_price', 12, 2);
            $table->decimal('total', 12, 2);
            $table->timestamps();
        });

        // Abonos y devoluciones, independientes de la tabla payments.
        Schema::create('reservation_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('reservation_id')->constrained()->restrictOnDelete();
            $table->foreignId('branch_id')->constrained()->restrictOnDelete();
            $table->foreignId('user_id')->constrained()->restrictOnDelete();
            $table->string('type', 10)->default('payment'); // payment | refund
            $table->string('method', 30);                   // cash | transfer
            $table->decimal('amount', 12, 2);               // siempre positivo
            $table->string('reference')->nullable();
            $table->string('reason')->nullable();           // motivo (devoluciones)
            $table->timestamp('paid_at');
            $table->timestamps();

            $table->index(['branch_id', 'paid_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reservation_payments');
        Schema::dropIfExists('reservation_items');
        Schema::dropIfExists('reservations');
    }
};
