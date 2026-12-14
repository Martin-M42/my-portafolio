"""Generate the downloadable CV with Python 3 and ReportLab."""
import json
from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = ROOT / 'public' / 'CV_WalterGuevara.pdf'
profile = json.loads((ROOT / 'src/page/profile.json').read_text(encoding='utf8'))
width, height = A4
margin = 42
navy, purple = '#103444', '#79438E'
c = canvas.Canvas(str(OUTPUT), pagesize=A4, invariant=True)
c.setTitle('Walter Martin Guevara - Desarrollador Full Stack')
c.setAuthor('Walter Martin Guevara')


def paragraph(top, text, size=11, leading=15, color=navy, bold=False, inset=0):
    style = ParagraphStyle('cv', fontName='Helvetica-Bold' if bold else 'Helvetica',
                           fontSize=size, leading=leading, textColor=HexColor(color))
    block = Paragraph(text, style)
    _, h = block.wrap(width - 2 * margin - inset, height)
    if top + h > height - 30:
        raise ValueError('El texto supera el margen inferior del CV')
    block.drawOn(c, margin, height - top - h)
    return top + h


def section(top, title):
    end = paragraph(top + 16, title, 12, 16, purple, True)
    c.setStrokeColor(HexColor('#D9C7E0'))
    c.line(margin, height - end - 3, width - margin, height - end - 3)
    return end + 10


def job(top, company, role, dates, description):
    end = paragraph(top, f'{company} | {role}', 12, 16, bold=True)
    end = paragraph(end + 2, dates, 10, 14, purple)
    return paragraph(end + 5, description)


c.setFillColor(HexColor(navy))
c.rect(0, height - 122, width, 122, fill=1, stroke=0)
c.saveState()
clip = c.beginPath()
clip.circle(width - margin - 43, height - 61, 43)
c.clipPath(clip, stroke=0)
c.drawImage(str(Path(__file__).with_name('photo.jpg')), width - margin - 86,
            height - 104, 86, 86, preserveAspectRatio=True)
c.restoreState()

white = '#FFFFFF'
y = paragraph(17, 'WALTER MARTIN GUEVARA', 22, 26, white, True, 100)
y = paragraph(y + 3, 'Desarrollador Full Stack', 14, 18, white, inset=100)
y = paragraph(y + 9, '<link href="mailto:martinguevara109@gmail.com">martinguevara109@gmail.com</link> | <link href="tel:+542644860479">+54 264 486 0479</link>', 10.5, 14, white, inset=100)
paragraph(y + 2, 'Tucumán 535 (N), San Juan Capital, Argentina (CP 5400)', 10, 14, white, inset=100)

y = section(122, 'PERFIL PROFESIONAL')
y = paragraph(y, profile['about'])
y = section(y, 'EXPERIENCIA LABORAL')
y = job(y, 'Gobierno de San Juan', 'Desarrollador Full Stack',
        'Enero de 2026 - actualidad', profile['government'])
y = job(y + 14, 'Destored', 'Desarrollador de front-end',
        'Agosto de 2023 - agosto de 2024',
        'Desarrollé interfaces para Aconex (turnos de clínica), A Todo Motor (gestión y cronometraje de competencias) y Yemas del Sol (gestión comercial), con React, Tailwind CSS, Material UI y React Query.')
y = section(y, 'HABILIDADES TÉCNICAS')
for label, skills in [
    ('Front-end', 'JavaScript, HTML, React, Next.js, Vue, Tailwind CSS, Material UI y React Query'),
    ('Lenguajes y back-end', 'C, Java, Spring Boot, Hibernate, Python, Flask y SQLAlchemy'),
    ('Bases de datos', 'MySQL, Prisma y HQL'),
    ('Herramientas', 'Git, GitHub, Docker Compose, Insomnia y Figma'),
    ('Entornos de desarrollo', 'Visual Studio Code, IntelliJ IDEA y Dev-C++'),
]:
    y = paragraph(y, f'<b>{label}</b> | {skills}') + 3
y = paragraph(y + 3, profile['ai'])
y = section(y, 'EDUCACIÓN')
y = paragraph(y, '<b>Licenciatura en Ciencias de la Computación</b> (en curso)')
y = paragraph(y, 'Universidad Nacional de San Juan, Facultad de Ciencias Exactas, Físicas y Naturales.')
y = paragraph(y + 6, 'Secundario completo. Colegio San Francisco de Asís.')
y = section(y, 'IDIOMAS')
paragraph(y, 'Inglés intermedio.')
c.save()
