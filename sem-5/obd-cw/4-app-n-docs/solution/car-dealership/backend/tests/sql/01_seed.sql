-- Скрипт заполнения БД тестовыми данными для AutoDealership (PostgreSQL)
-- Примечание: в app/api/sales.py проверяется статус автомобиля с именем 'Продан'

BEGIN;

INSERT INTO positions (id, name)
VALUES
    (1, 'Менеджер продаж'),
    (2, 'Старший менеджер продаж'),
    (3, 'Мастер-приёмщик сервиса')
ON CONFLICT (id) DO NOTHING;

-- 1. Пользователи (CLIENT и MANAGER)
-- password_hash — пример bcrypt-хэша; при необходимости замените на актуальный хэш из passlib/bcrypt
INSERT INTO users (id, email, phone, password_hash, first_name, last_name, patronymic, role, position_id)
VALUES
    (1, 'manager1@autodealership.local', '+79990001101', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Алексей', 'Смирнов', 'Сергеевич', 'MANAGER', 2),
    (2, 'manager2@autodealership.local', '+79990001102', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Мария', 'Волкова', 'Дмитриевна', 'MANAGER', 3),
    (3, 'client1@autodealership.local', '+79990002201', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Иван', 'Петров', 'Александрович', 'CLIENT', NULL),
    (4, 'client2@autodealership.local', '+79990002202', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Елена', 'Соколова', 'Игоревна', 'CLIENT', NULL),
    (5, 'client3@autodealership.local', '+79990002203', '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW', 'Дмитрий', 'Морозов', NULL, 'CLIENT', NULL)
ON CONFLICT (id) DO NOTHING;

-- 2. Справочники автомобилей
INSERT INTO car_models (id, brand, model)
VALUES
    (1, 'Toyota', 'Camry'),
    (2, 'BMW', 'X5'),
    (3, 'Hyundai', 'Tucson'),
    (4, 'Porsche', 'Cayenne')
ON CONFLICT (id) DO NOTHING;

INSERT INTO body_types (id, name)
VALUES
    (1, 'Седан'),
    (2, 'Внедорожник'),
    (3, 'Кроссовер'),
    (4, 'Купе')
ON CONFLICT (id) DO NOTHING;

INSERT INTO drive_types (id, name)
VALUES
    (1, 'Передний'),
    (2, 'Задний'),
    (3, 'Полный')
ON CONFLICT (id) DO NOTHING;

INSERT INTO transmission_types (id, name)
VALUES
    (1, 'Автомат'),
    (2, 'Робот'),
    (3, 'Механика')
ON CONFLICT (id) DO NOTHING;

INSERT INTO colors (id, name, hex_code)
VALUES
    (1, 'Чёрный металлик', '#111827'),
    (2, 'Белый перламутр', '#F9FAFB'),
    (3, 'Серебристый', '#9CA3AF'),
    (4, 'Тёмно-синий', '#1E3A8A')
ON CONFLICT (id) DO NOTHING;

INSERT INTO countries (id, name)
VALUES
    (1, 'Япония'),
    (2, 'Германия'),
    (3, 'Южная Корея'),
    (4, 'Словакия')
ON CONFLICT (id) DO NOTHING;

INSERT INTO car_statuses (id, name)
VALUES
    (1, 'В наличии'),
    (2, 'Забронирован'),
    (3, 'Продан'),
    (4, 'В пути')
ON CONFLICT (id) DO NOTHING;

-- 3. Автомобили
INSERT INTO cars (
    id, model_id, body_type_id, drive_type_id, transmission_type_id,
    color_id, country_id, status_id, vin, year, mileage, price, image_url
)
VALUES
    (1, 1, 1, 1, 1, 1, 1, 1, 'XW7BF4FK00S100001', 2024, 15, 3850000.00, '/static/cars/camry-2024.jpg'),
    (2, 2, 2, 3, 1, 4, 2, 2, 'WBA21EH0909A10002', 2024, 120, 9600000.00, '/static/cars/bmw-x5-2024.jpg'),
    (3, 3, 3, 3, 2, 3, 3, 1, 'TMAJ3812ARJ100003', 2023, 14500, 3120000.00, '/static/cars/tucson-2023.jpg'),
    (4, 4, 2, 3, 1, 2, 4, 3, 'WP1ZZZ9Y0RDA10004', 2024, 50, 12400000.00, '/static/cars/cayenne-2024.jpg')
ON CONFLICT (id) DO NOTHING;

-- 4. Заявки на тест-драйв
INSERT INTO test_drive_bookings (id, car_id, client_id, booking_date, booking_time, comment, status)
VALUES
    (1, 1, 3, '2026-12-20', '11:00:00', 'Хочу проверить динамику в городском режиме', 'CONFIRMED'),
    (2, 2, 4, '2026-12-21', '14:30:00', 'Интересует работа пневмоподвески', 'PENDING'),
    (3, 3, 5, '2026-12-22', '16:00:00', NULL, 'CANCELLED')
ON CONFLICT (id) DO NOTHING;

-- 5. Оплаты бронирования
INSERT INTO booking_payments (id, car_id, client_id, amount, payment_timestamp, status)
VALUES
    (1, 2, 4, 150000.00, '2026-12-15 10:25:00', 'PAID'),
    (2, 4, 3, 300000.00, '2026-12-10 15:40:00', 'PAID')
ON CONFLICT (id) DO NOTHING;

-- 6. Договоры купли-продажи
INSERT INTO sales_contracts (id, car_id, client_id, manager_id, contract_timestamp, total_amount, payment_type)
VALUES
    (1, 4, 3, 1, '2026-12-12 17:15:00', 12400000.00, 'BANK_TRANSFER')
ON CONFLICT (id) DO NOTHING;

-- 7. Справочник услуг сервиса, заказ-наряды и позиции заказ-нарядов
INSERT INTO service_types (id, name, base_price)
VALUES
    (1, 'Плановое ТО (замена масла и фильтров)', 14500.00),
    (2, 'Компьютерная диагностика электроники', 4200.00),
    (3, 'Шиномонтаж и балансировка (комплект)', 6000.00),
    (4, 'Регулировка развал-схождения', 5200.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO service_orders (id, client_id, manager_id, car_vin, entry_date, planned_issue_date, status)
VALUES
    (1, 3, 2, 'WP1ZZZ9Y0RDA10004', '2026-12-14', '2026-12-15', 'COMPLETED'),
    (2, 4, 2, 'WBA21EH0909A10002', '2026-12-16', '2026-12-18', 'IN_PROGRESS')
ON CONFLICT (id) DO NOTHING;

INSERT INTO service_order_details (id, order_id, service_type_id, quantity, price)
VALUES
    (1, 1, 1, 1, 14500.00),
    (2, 1, 3, 1, 6000.00),
    (3, 2, 2, 1, 4200.00),
    (4, 2, 4, 1, 5200.00)
ON CONFLICT (id) DO NOTHING;

-- 8. Синхронизация последовательностей (SERIAL / IDENTITY)
SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1), true);
SELECT setval(pg_get_serial_sequence('car_models', 'id'), COALESCE((SELECT MAX(id) FROM car_models), 1), true);
SELECT setval(pg_get_serial_sequence('body_types', 'id'), COALESCE((SELECT MAX(id) FROM body_types), 1), true);
SELECT setval(pg_get_serial_sequence('drive_types', 'id'), COALESCE((SELECT MAX(id) FROM drive_types), 1), true);
SELECT setval(pg_get_serial_sequence('transmission_types', 'id'), COALESCE((SELECT MAX(id) FROM transmission_types), 1), true);
SELECT setval(pg_get_serial_sequence('colors', 'id'), COALESCE((SELECT MAX(id) FROM colors), 1), true);
SELECT setval(pg_get_serial_sequence('countries', 'id'), COALESCE((SELECT MAX(id) FROM countries), 1), true);
SELECT setval(pg_get_serial_sequence('car_statuses', 'id'), COALESCE((SELECT MAX(id) FROM car_statuses), 1), true);
SELECT setval(pg_get_serial_sequence('cars', 'id'), COALESCE((SELECT MAX(id) FROM cars), 1), true);
SELECT setval(pg_get_serial_sequence('test_drive_bookings', 'id'), COALESCE((SELECT MAX(id) FROM test_drive_bookings), 1), true);
SELECT setval(pg_get_serial_sequence('booking_payments', 'id'), COALESCE((SELECT MAX(id) FROM booking_payments), 1), true);
SELECT setval(pg_get_serial_sequence('sales_contracts', 'id'), COALESCE((SELECT MAX(id) FROM sales_contracts), 1), true);
SELECT setval(pg_get_serial_sequence('service_types', 'id'), COALESCE((SELECT MAX(id) FROM service_types), 1), true);
SELECT setval(pg_get_serial_sequence('service_orders', 'id'), COALESCE((SELECT MAX(id) FROM service_orders), 1), true);
SELECT setval(pg_get_serial_sequence('service_order_details', 'id'), COALESCE((SELECT MAX(id) FROM service_order_details), 1), true);
SELECT setval(pg_get_serial_sequence('positions', 'id'), COALESCE((SELECT MAX(id) FROM positions), 1), true);

COMMIT;