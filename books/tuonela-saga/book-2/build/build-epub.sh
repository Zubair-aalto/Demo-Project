#!/bin/sh
# Rebuild the Book 2 ebook. Run from book-2/.
pandoc front-matter/title.md front-matter/copyright.md front-matter/so-far.md front-matter/pronunciation.md chapter-*.md front-matter/about.md \
  -f markdown -t epub3 --toc --toc-depth=1 --split-level=1 \
  --css build/style.css --epub-metadata=build/epub-meta.xml \
  --epub-cover-image=../covers/drafts/book2-swans-lament.jpg \
  -o build/the-swans-lament.epub
