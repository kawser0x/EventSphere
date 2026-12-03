<?php

declare(strict_types=1);

namespace EventSphere;

use DateTimeImmutable;
use DateTimeZone;

final class Market
{
    public const COUNTRY_CODE = 'BD';
    public const CURRENCY = 'BDT';
    public const TIME_ZONE = 'Asia/Dhaka';
    public const EVENT_CATEGORIES = ['birthday', 'wedding', 'concert', 'corporate', 'cultural', 'others'];

    // Districts listed by the Bangladesh National Portal.
    public const DISTRICTS = [
        'Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria',
        'Chandpur', 'Chapainawabganj', 'Chattogram', 'Chuadanga', "Cox's Bazar", 'Cumilla',
        'Dhaka', 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj', 'Habiganj',
        'Jamalpur', 'Jashore', 'Jhalokathi', 'Jhenaidah', 'Joypurhat', 'Khagrachhari', 'Khulna',
        'Kishoreganj', 'Kurigram', 'Kushtia', 'Lakshmipur', 'Lalmonirhat', 'Madaripur', 'Magura',
        'Manikganj', 'Meherpur', 'Moulvibazar', 'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail',
        'Narayanganj', 'Narsingdi', 'Natore', 'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna',
        'Panchagarh', 'Patuakhali', 'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati', 'Rangpur',
        'Satkhira', 'Shariatpur', 'Sherpur', 'Sirajganj', 'Sunamganj', 'Sylhet', 'Tangail', 'Thakurgaon',
    ];

    public static function nextServiceDay(): DateTimeImmutable
    {
        return new DateTimeImmutable('tomorrow', new DateTimeZone(self::TIME_ZONE));
    }
}
