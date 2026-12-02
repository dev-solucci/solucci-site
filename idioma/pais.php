<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store, max-age=0');
header('CDN-Cache-Control: no-store');
header('X-LiteSpeed-Cache-Control: no-cache');

$country = $_SERVER['GEOIP_COUNTRY_CODE'] ?? $_SERVER['REDIRECT_GEOIP_COUNTRY_CODE']
    ?? (getenv('GEOIP_COUNTRY_CODE') ?: getenv('REDIRECT_GEOIP_COUNTRY_CODE') ?: '');
echo json_encode(['country' => preg_match('/^[A-Z]{2}$/D', $country) === 1 ? $country : null]);
