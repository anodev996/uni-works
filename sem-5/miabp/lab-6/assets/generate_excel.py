import pandas as pd
from openpyxl import Workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side


def create_lab6_excel():
    file_name = "Лабораторная_работа_6_Анализ_времени.xlsx"

    # Исходные данные по бизнес-процессу "Ремонт квартиры" (Вариант 8)
    tasks_data = [
        {
            "ID": "A1",
            "Действие": "Приём заявки и обследование квартиры",
            "Исполнитель": "Консультант, Мастер",
            "T_чист (ч)": 4,
            "T_факт (ч)": 8,
        },
        {
            "ID": "A2",
            "Действие": "Составление сметы и заключение договора",
            "Исполнитель": "Мастер",
            "T_чист (ч)": 6,
            "T_факт (ч)": 12,
        },
        {
            "ID": "A3",
            "Действие": "Разработка дизайн-проекта",
            "Исполнитель": "Дизайнер",
            "T_чист (ч)": 40,
            "T_факт (ч)": 48,
        },
        {
            "ID": "A4",
            "Действие": "Согласование дизайн-проекта",
            "Исполнитель": "Дизайнер, Клиент",
            "T_чист (ч)": 4,
            "T_факт (ч)": 16,
        },
        {
            "ID": "A5",
            "Действие": "Составление плана работ и спецификации",
            "Исполнитель": "Мастер",
            "T_чист (ч)": 4,
            "T_факт (ч)": 8,
        },
        {
            "ID": "A6",
            "Действие": "Закупка и доставка материалов",
            "Исполнитель": "Отдел закупок",
            "T_чист (ч)": 16,
            "T_факт (ч)": 24,
        },
        {
            "ID": "A7",
            "Действие": "Подготовка помещения и ремонтные работы",
            "Исполнитель": "Строительная бригада",
            "T_чист (ч)": 80,
            "T_факт (ч)": 96,
        },
        {
            "ID": "A8",
            "Действие": "Контроль качества работ",
            "Исполнитель": "Мастер",
            "T_чист (ч)": 4,
            "T_факт (ч)": 8,
        },
        {
            "ID": "A9",
            "Действие": "Исправление дефектов",
            "Исполнитель": "Строительная бригада",
            "T_чист (ч)": 8,
            "T_факт (ч)": 12,
        },
        {
            "ID": "A10",
            "Действие": "Выставление счёта и подписание акта приёмки",
            "Исполнитель": "Мастер, Клиент",
            "T_чист (ч)": 2,
            "T_факт (ч)": 4,
        },
    ]

    wb = Workbook()

    # -------------------------------------------------------------
    # Лист 1: Метрики времени и Гистограмма
    # -------------------------------------------------------------
    ws1 = wb.active
    ws1.title = "Метрики_времени"

    headers = [
        "ID",
        "Бизнес-действие",
        "Ответственный исполнитель",
        "Чистое время T_чист (ч)",
        "Фактическое время T_факт (ч)",
        "Время простоя/ожидания T_ожид (ч)",
        "Эффективность шага PCE (%)",
    ]

    ws1.append(headers)

    # Стилизация заголовка
    header_fill = PatternFill(
        start_color="1F497D", end_color="1F497D", fill_type="solid"
    )
    header_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    thin_border = Border(
        left=Side(style="thin", color="D9D9D9"),
        right=Side(style="thin", color="D9D9D9"),
        top=Side(style="thin", color="D9D9D9"),
        bottom=Side(style="thin", color="D9D9D9"),
    )

    for col in range(1, len(headers) + 1):
        cell = ws1.cell(row=1, column=col)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(
            horizontal="center", vertical="center", wrap_text=True
        )

    # Заполнение данных
    for row_idx, item in enumerate(tasks_data, start=2):
        t_net = item["T_чист (ч)"]
        t_fact = item["T_факт (ч)"]
        t_wait = t_fact - t_net
        pce = round((t_net / t_fact) * 100, 2)

        ws1.cell(row=row_idx, column=1, value=item["ID"]).alignment = Alignment(
            horizontal="center"
        )
        ws1.cell(row=row_idx, column=2, value=item["Действие"])
        ws1.cell(row=row_idx, column=3, value=item["Исполнитель"])
        ws1.cell(row=row_idx, column=4, value=t_net).alignment = Alignment(
            horizontal="right"
        )
        ws1.cell(row=row_idx, column=5, value=t_fact).alignment = Alignment(
            horizontal="right"
        )
        ws1.cell(row=row_idx, column=6, value=t_wait).alignment = Alignment(
            horizontal="right"
        )
        ws1.cell(row=row_idx, column=7, value=pce).alignment = Alignment(
            horizontal="right"
        )

        for c in range(1, 8):
            ws1.cell(row=row_idx, column=c).border = thin_border

    # Итоговая строка
    total_row = len(tasks_data) + 2
    ws1.cell(row=total_row, column=1, value="ИТОГО").font = Font(bold=True)
    ws1.cell(row=total_row, column=1).alignment = Alignment(horizontal="center")
    ws1.cell(
        row=total_row, column=2, value="Суммарные затраты времени процесса"
    ).font = Font(bold=True)
    ws1.cell(row=total_row, column=4, value=f"=SUM(D2:D11)").font = Font(
        bold=True
    )
    ws1.cell(row=total_row, column=5, value=f"=SUM(E2:E11)").font = Font(
        bold=True
    )
    ws1.cell(row=total_row, column=6, value=f"=SUM(F2:F11)").font = Font(
        bold=True
    )
    ws1.cell(row=total_row, column=7, value=f"=ROUND(D{total_row}/E{total_row}*100, 2)").font = Font(
        bold=True
    )

    # Построение гистограммы сравнения времени
    chart = BarChart()
    chart.type = "col"
    chart.style = 10
    chart.title = (
        "Сравнение «чистого» и фактического времени выполнения операций (часы)"
    )
    chart.y_axis.title = "Время (часы)"
    chart.x_axis.title = "Шаги процесса"

    data_ref = Reference(ws1, min_col=4, min_row=1, max_col=5, max_row=11)
    cats_ref = Reference(ws1, min_col=1, min_row=2, max_row=11)
    chart.add_data(data_ref, titles_from_data=True)
    chart.set_categories(cats_ref)
    chart.width = 18
    chart.height = 10

    ws1.add_chart(chart, "I2")

    # -------------------------------------------------------------
    # Лист 2: Критический путь
    # -------------------------------------------------------------
    ws2 = wb.create_sheet(title="Критический_путь")

    cp_headers = ["Параметр анализа", "Значение", "Единица измерения"]
    ws2.append(cp_headers)
    for col in range(1, 4):
        cell = ws2.cell(row=1, column=col)
        cell.fill = PatternFill(
            start_color="C00000", end_color="C00000", fill_type="solid"
        )
        cell.font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center")

    cp_data = [
        [
            "Последовательность Критического пути",
            "A1 ➔ A2 ➔ A3 ➔ A4 ➔ A5 ➔ A6 ➔ A7 ➔ A8 ➔ A9 ➔ A10",
            "Шаги",
        ],
        ["Общее чистое время прохождения (T_чист_крит)", 168, "часов"],
        ["Общее фактическое время прохождения (T_факт_крит)", 236, "часов"],
        ["Общее время ожидания и задержек", 68, "часов"],
        [
            "Эффективность цикла процессов (PCE)",
            71.19,
            "%",
        ],
        ["Длительность в рабочих днях (8ч/день)", 29.5, "рабочих дней"],
    ]

    for r_idx, row in enumerate(cp_data, start=2):
        for c_idx, val in enumerate(row, start=1):
            c = ws2.cell(row=r_idx, column=c_idx, value=val)
            c.border = thin_border
            if c_idx == 2:
                c.font = Font(bold=True)

    # -------------------------------------------------------------
    # Лист 3: Диаграмма Ганта (данные для конкретного экземпляра)
    # -------------------------------------------------------------
    ws3 = wb.create_sheet(title="Диаграмма_Ганта")

    gantt_headers = [
        "ID",
        "Действие",
        "Исполнитель",
        "Время начала (ч)",
        "Длительность T_факт (ч)",
        "Время окончания (ч)",
    ]
    ws3.append(gantt_headers)

    for col in range(1, 7):
        cell = ws3.cell(row=1, column=col)
        cell.fill = PatternFill(
            start_color="366092", end_color="366092", fill_type="solid"
        )
        cell.font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center")

    current_time = 0
    for idx, item in enumerate(tasks_data, start=2):
        t_fact = item["T_факт (ч)"]
        start_t = current_time
        end_t = start_t + t_fact
        current_time = end_t

        ws3.cell(row=idx, column=1, value=item["ID"]).alignment = Alignment(
            horizontal="center"
        )
        ws3.cell(row=idx, column=2, value=item["Действие"])
        ws3.cell(row=idx, column=3, value=item["Исполнитель"])
        ws3.cell(row=idx, column=4, value=start_t).alignment = Alignment(
            horizontal="right"
        )
        ws3.cell(row=idx, column=5, value=t_fact).alignment = Alignment(
            horizontal="right"
        )
        ws3.cell(row=idx, column=6, value=end_t).alignment = Alignment(
            horizontal="right"
        )

        for c in range(1, 7):
            ws3.cell(row=idx, column=c).border = thin_border

    # Автонастройка ширины колонок для всех листов
    for sheet in wb.worksheets:
        for col in sheet.columns:
            max_len = max(len(str(cell.value or "")) for cell in col)
            col_letter = col[0].column_letter
            sheet.column_dimensions[col_letter].width = max(max_len + 4, 12)

    wb.save(file_name)
    print(
        f"Файл '{file_name}' успешно сгенерирован и содержит таблицы, диаграмму и расчет критического пути!"
    )


if __name__ == "__main__":
    create_lab6_excel()