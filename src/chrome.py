"""Общие куски разметки: шапка, меню, подвал, плашка cookie. p = '' для главной, 'index.html' для страниц средств."""
import json
import os

WM = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data', 'wordmark.json'), encoding='utf-8'))


LOGO_VB = '-2 -2 %s %s' % (round(WM['w'] + 4, 2), round(WM['cap'] + 4, 2))
# знак рисуется один раз, в шапке; подвал ссылается на него
LOGO = '<svg viewBox="%s" aria-hidden="true"><g id="wm" fill="currentColor">%s</g></svg>' % (LOGO_VB, ''.join('<path d="%s"/>' % l['d'] for l in WM['letters']))
LOGO_USE = '<svg viewBox="%s" aria-hidden="true"><use href="#wm"/></svg>' % LOGO_VB


VET = False  # мнения врачей: включает сборка, когда есть согласованные отзывы или случаи


def nav_links(p):
    return [('Линейка', p + '#liniya'), ('Как это работает', p + '#tehnologiya'), ('Как применять', p + '#primenenie')] + (
        [('Мнения врачей', 'vrachi.html' if p else '#vrachi')] if VET else []) + [('О нас', p + '#o-nas'), ('Вопросы', p + '#voprosy')]


def back_row(href, crumbs, any_page=False):
    """Строка "Назад" и крошки. any_page: возвращать на любую предыдущую страницу сайта, а не только на главную."""
    sep = '<span aria-hidden="true">/</span>'
    cr = sep.join(['<a href="index.html">Главная</a>'] + ['<a href="%s">%s</a>' % c if isinstance(c, tuple) else '<span aria-current="page">%s</span>' % c for c in crumbs])
    return ('<div class="pnav wrap"><span class="pbslot"><a class="pback" href="%s" data-back%s aria-label="Назад, туда, откуда вы пришли"><span class="pbi" aria-hidden="true">'
            '<svg viewBox="0 0 24 24"><path d="M19 12H6M11 6.5 5.5 12 11 17.5"/></svg></span><span>Назад</span></a></span>\n'
            '  <nav class="crumbs" aria-label="Навигация">%s</nav></div>' % (href, '="any"' if any_page else '', cr))


def header(p, skip='kupit'):
    links = ''.join('<a href="%s">%s</a>' % (h, t) for t, h in nav_links(p))
    if p:
        logo = '<a class="logo" href="index.html#liniya" data-back aria-label="REGINOX, назад на главную">%s</a>' % LOGO
    else:
        logo = '<a class="logo" href="#" aria-label="REGINOX, к заставке">%s</a>' % LOGO
    return ('<a class="skip" href="#%s">К содержанию</a>\n<header class="top%s" id="top">\n  %s\n  <nav class="nav" aria-label="Разделы">\n    %s\n'
            '    <a class="btn s sm" href="%s#partnery">Клиникам и партнерам</a><a class="btn p sm" href="%s#gde-kupit">Где купить</a>\n'
            '  </nav>\n  <button class="btn s sm menu-b" type="button" id="menuB" aria-expanded="false" aria-controls="mnav">Меню</button>\n</header>'
            % (skip if p else 'liniya', ' solid' if p else '', logo, links, p, p))


def menu(p):
    ls = nav_links(p)
    ls = ls[:3] + [('Отзывы', p + '#otzyvy')] + ls[3:-2] + [('Конгресс', p + '#kongress')] + ls[-2:]
    links = ''.join('<a href="%s">%s</a>' % (h, t) for t, h in ls)
    return ('<div class="mnav" id="mnav">\n  <nav class="ml" aria-label="Меню">%s</nav>\n'
            '  <div class="mb"><a class="btn p" href="%s#gde-kupit">Где купить</a><a class="btn s" href="%s#partnery">Клиникам и партнерам</a></div>\n'
            '  <div class="mc"><a href="tel:+79213946834">+7 (921) 394-68-34</a><a href="mailto:reginox@ns-rabies.ru">reginox@ns-rabies.ru</a></div>\n</div>'
            % (links, p, p))


def footer(p):
    home = 'href="index.html"' if p else 'href="#" data-start'
    return '''<footer class="ft dark" id="kontakty">
  <canvas class="ft-bgc" aria-hidden="true"></canvas>
  <div class="wrap">
    <div class="ft-top">
      <div class="ft-brand"><a class="ft-logo" %s aria-label="REGINOX, на главную">%s</a><p class="ft-tag">Новая биология заботы</p></div>
      <div class="ft-c">
        <div><span class="k">Телефон</span><a class="v" href="tel:+79213946834">+7 (921) 394-68-34</a></div>
        <div><span class="k">Почта</span><a class="v" href="mailto:reginox@ns-rabies.ru">reginox@ns-rabies.ru</a></div>
        <div><span class="k">VK</span><a class="v" href="https://vk.ru/reginox_ns" target="_blank" rel="noopener">vk.ru/reginox_ns</a></div>
        <div><span class="k">Telegram</span><a class="v" href="https://t.me/animalstem" target="_blank" rel="noopener">t.me/animalstem</a></div>
      </div>
    </div>
    <p class="ft-req">ООО «Стэм Реновацио», ИНН 7810748171, ОГРН 1197847020172. 196006, Санкт-Петербург, Московский пр-т, д. 91, лит. А, пом. 10Н, оф. 510.</p>
    <details class="ft-law" id="pravo">
      <summary>Правовая информация<span aria-hidden="true"></span></summary>
      <ul class="ft-legal">
        <li>Зоогигиенические средства. Не являются лекарственными препаратами.</li>
        <li id="snoska">*Технология получения секретома защищена патентом RU 2662172, ООО «Стэм Реновацио» использует ее по исключительной лицензии. Формула Регинокс Дентал защищена патентом RU 2854906.</li>
        <li>REGINOX и РЕГИНОКС - товарные знаки ООО «НовиСтем», ООО «Стэм Реновацио» использует их по исключительной лицензии.</li>
      </ul>
    </details>
    <div class="ft-bot">
      <nav aria-label="Конгресс и документы"><a href="%s#kongress">Конгресс ANIMALSTEM</a><a href="politika.html">Политика обработки персональных данных</a><a href="soglasie.html">Согласие на обработку персональных данных</a><a href="#" data-ck>Настройки cookie</a></nav>
      <div class="ft-end"><span>© <span data-year>2026</span> ООО «Стэм Реновацио»</span><a class="ft-made" href="mailto:cellar.design@proton.me" aria-label="design by CELLAR, написать студии: cellar.design@proton.me"><i>design by</i> <b>CELLAR</b></a></div>
    </div>
  </div>
</footer>''' % (home, LOGO_USE, p)


COOKIE = ('<div class="ck" id="ck" role="region" aria-label="Файлы cookie"><p>Мы используем файлы cookie и Яндекс Метрику, чтобы сайт работал '
          'и мы понимали, какие разделы полезны. Подробнее - в <a href="politika.html#cookie">политике обработки персональных данных</a>.</p>'
          '<div class="ck-a"><button class="btn p sm" type="button" data-ck-v="all">Принять</button>'
          '<button class="btn s sm" type="button" data-ck-v="nec">Только необходимые</button></div></div>')


def buybar(href, label='Где купить'):
    return '<nav class="buybar" aria-label="Быстрая ссылка"><a class="btn p" href="%s">%s</a></nav>' % (href, label)
