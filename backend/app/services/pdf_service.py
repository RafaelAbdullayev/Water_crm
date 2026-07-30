from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, cm
from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.pdfgen import canvas
import os
from datetime import datetime

def generate_invoice_pdf(order, user, product, filename="invoice.pdf"):
    """Генерация PDF накладной"""
    
    # Создаем папку для PDF если ее нет
    os.makedirs("invoices", exist_ok=True)
    filepath = f"invoices/{filename}"
    
    # Создаем PDF документ
    doc = SimpleDocTemplate(filepath, pagesize=A4, 
                           rightMargin=72, leftMargin=72,
                           topMargin=72, bottomMargin=72)
    
    styles = getSampleStyleSheet()
    story = []
    
    # Заголовок
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=24,
        textColor=colors.HexColor('#1a237e'),
        alignment=TA_CENTER,
        spaceAfter=30
    )
    
    story.append(Paragraph("💧 Green World", title_style))
    story.append(Paragraph("СЧЕТ-ФАКТУРА (НАКЛАДНАЯ)", styles['Heading2']))
    story.append(Spacer(1, 20))
    
    # Номер и дата
    info_style = ParagraphStyle(
        'Info',
        parent=styles['Normal'],
        fontSize=12,
        spaceAfter=6
    )
    
    story.append(Paragraph(f"<b>Номер:</b> {order.id}", info_style))
    story.append(Paragraph(f"<b>Дата:</b> {datetime.now().strftime('%d.%m.%Y')}", info_style))
    story.append(Spacer(1, 10))
    
    # Информация о клиенте
    story.append(Paragraph("<b>Информация о клиенте:</b>", styles['Heading4']))
    story.append(Paragraph(f"<b>Компания:</b> {user.company_name or 'Не указано'}", info_style))
    story.append(Paragraph(f"<b>Контактное лицо:</b> {user.full_name or 'Не указано'}", info_style))
    story.append(Paragraph(f"<b>Телефон:</b> {user.phone or 'Не указан'}", info_style))
    story.append(Paragraph(f"<b>ИНН:</b> {user.inn or 'Не указан'}", info_style))
    story.append(Paragraph(f"<b>Адрес доставки:</b> {order.delivery_address or 'Не указан'}", info_style))
    story.append(Spacer(1, 20))
    
    # Таблица товаров
    story.append(Paragraph("<b>Товары:</b>", styles['Heading4']))
    
    data = [
        ['№', 'Наименование', 'Кол-во', 'Цена', 'Сумма']
    ]
    
    data.append([
        '1',
        product.name,
        str(order.quantity),
        f"{product.price:.2f} ₽",
        f"{order.total_price:.2f} ₽"
    ])
    
    table = Table(data, colWidths=[40, 250, 60, 80, 100])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1a237e')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 12),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
    ]))
    
    story.append(table)
    story.append(Spacer(1, 20))
    
    # Итого
    total_style = ParagraphStyle(
        'Total',
        parent=styles['Normal'],
        fontSize=16,
        textColor=colors.HexColor('#1a237e'),
        alignment=TA_RIGHT,
        spaceAfter=20
    )
    story.append(Paragraph(f"<b>ИТОГО К ОПЛАТЕ: {order.total_price:.2f} ₽</b>", total_style))
    
    # Подписи
    story.append(Spacer(1, 40))
    signature_style = ParagraphStyle(
        'Signature',
        parent=styles['Normal'],
        fontSize=10,
        alignment=TA_CENTER,
        textColor=colors.grey
    )
    
    story.append(Paragraph("Руководитель: _________________ / _______________", signature_style))
    story.append(Spacer(1, 10))
    story.append(Paragraph("Главный бухгалтер: _____________ / _______________", signature_style))
    story.append(Spacer(1, 20))
    story.append(Paragraph("М.П.", signature_style))
    
    # Строим PDF
    doc.build(story)
    return filepath