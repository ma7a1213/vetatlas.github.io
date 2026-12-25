/* Public overview photographs are loaded only after the visitor opens them.
   The template is inert (no image request before insertion). */
'use strict';
document.querySelectorAll('details[data-vet-static-photo]').forEach(details => {
  details.addEventListener('toggle', () => {
    if (!details.open) return;
    const content = details.querySelector('template');
    if (!content) return;
    const revealed = content.content.cloneNode(true);
    const image = revealed.querySelector('img[data-vet-photo-src]');
    if (!image) return;
    image.src = image.dataset.vetPhotoSrc;
    delete image.dataset.vetPhotoSrc;
    content.replaceWith(revealed);
  });
});
