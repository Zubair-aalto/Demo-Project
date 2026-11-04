#!/bin/sh
# Rebuild the ebook from the chapter files. Run from book-1/.
pandoc front-matter/title.md front-matter/copyright.md front-matter/pronunciation.md chapter-*.md front-matter/about.md \
  -f markdown -t epub3 --toc --toc-depth=1 --split-level=1 \
  --css build/style.css --epub-metadata=build/epub-meta.xml \
  --epub-cover-image=../covers/drafts/concept-B2-feather.jpg \
  -o build/the-ferrymans-bargain.epub
