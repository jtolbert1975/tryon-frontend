import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { SITE } from '../data/site.config';

/** Sets <link rel="canonical"> so each page declares one official URL (also baked into prerendered HTML). */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private doc = inject(DOCUMENT);

  setCanonical(path: string): void {
    const clean = path === '/' ? '' : path.replace(/\/+$/, '');
    const href = `${SITE.baseUrl}${clean || '/'}`;
    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}
