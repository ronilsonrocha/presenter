from django.db import transaction

from .models import BibleBook, BibleVerse, BibleVersion


@transaction.atomic
def import_verses_from_payload(version: BibleVersion, payload: object) -> int:
    """
    Importa livros e versículos de um payload JSON para uma `BibleVersion`.
    Suporta estrutura `{ "books": [{ "name", "abbrev", "order", "chapters": { "1": [...] } }] }`.
    """
    if not isinstance(payload, dict):
        return 0

    books_data = payload.get('books')
    if not isinstance(books_data, list):
        return 0

    created_count = 0
    for idx, book_data in enumerate(books_data, start=1):
        if not isinstance(book_data, dict):
            continue

        book_name = str(book_data.get('name', '')).strip()
        if not book_name:
            continue

        order = int(book_data.get('order', idx))
        abbrev = str(book_data.get('abbrev', book_name[:3])).strip()[:16]
        testament = str(book_data.get('testament', BibleBook.Testament.OLD))
        if testament not in (BibleBook.Testament.OLD, BibleBook.Testament.NEW):
            testament = BibleBook.Testament.OLD

        chapters_raw = book_data.get('chapters')
        chapters_dict = chapters_raw if isinstance(chapters_raw, dict) else {}

        book, _ = BibleBook.objects.get_or_create(
            name=book_name,
            defaults={
                'order': order,
                'abbrev': abbrev,
                'testament': testament,
                'chapters_count': max(len(chapters_dict), 1),
            },
        )
        if len(chapters_dict) > book.chapters_count:
            book.chapters_count = len(chapters_dict)
            book.save(update_fields=['chapters_count'])

        verses_to_upsert: list[BibleVerse] = []
        for chapter_key, verses_list in chapters_dict.items():
            if not isinstance(verses_list, list):
                continue
            chapter_num = int(chapter_key)
            for verse_item in verses_list:
                if not isinstance(verse_item, dict):
                    continue
                verse_num = int(verse_item.get('number', 0))
                verse_text = str(verse_item.get('text', '')).strip()
                if verse_num <= 0 or not verse_text:
                    continue
                metric_badge = int(verse_item.get('metric_badge', verse_item.get('metricBadge', 0)))
                verses_to_upsert.append(
                    BibleVerse(
                        version=version,
                        book=book,
                        chapter=chapter_num,
                        number=verse_num,
                        text=verse_text,
                        metric_badge=max(metric_badge, 0),
                    )
                )

        if verses_to_upsert:
            BibleVerse.objects.bulk_create(
                verses_to_upsert,
                update_conflicts=True,
                unique_fields=['version', 'book', 'chapter', 'number'],
                update_fields=['text', 'metric_badge'],
            )
            created_count += len(verses_to_upsert)

    return created_count
