-- Скрипт полной очистки всех сущностей БД AutoDealership (PostgreSQL)
-- Удаляет все строки из зависимых и справочных таблиц и сбрасывает счётчики идентификаторов

BEGIN;

TRUNCATE TABLE
    service_order_details,
    service_orders,
    service_types,
    sales_contracts,
    booking_payments,
    test_drive_bookings,
    cars,
    car_models,
    body_types,
    drive_types,
    transmission_types,
    colors,
    countries,
    car_statuses,
    users,
    positions
RESTART IDENTITY CASCADE;

COMMIT;