<?php

namespace App\Enums;

enum OrderStatusEnum: string
{
    case PENDING = 'pending';
    case COMPLETED = 'completed';
    case CANCELED = 'canceled';
    case REFUNDED = 'refunded';

    public static function values(): array
    {
        return array_map(fn(self $status) => $status->value, self::cases());
    }

    public static function labels(): array
    {
        return [
            self::PENDING->value => 'Pending',
            self::COMPLETED->value => 'Completed',
            self::CANCELED->value => 'Canceled',
            self::REFUNDED->value => 'Refunded',
        ];
    }

    public function label(): string
    {
        return self::labels()[$this->value];
    }

    public function color(): string
    {
        return match($this) {
            self::PENDING => 'yellow',
            self::COMPLETED => 'green',
            self::CANCELED => 'red',
            self::REFUNDED => 'blue',
        };
    }
}
