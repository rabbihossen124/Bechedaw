'use client';

import {
  faClock,
  faEnvelope,
  faLocationDot,
  faPhone,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { PageBanner } from '@/components/ui/PageBanner';
import { SITE_CONFIG } from '@/constants/site';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    toast.success('Your message has been received. We will get back to you soon!');
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  }

  return (
    <div>
      <PageBanner
        title="Contact Us"
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Contact' }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="text-2xl font-medium text-ink">Get in Touch</h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted">
              Have a question about buying, selling, verification, or an order? Reach out to the
              Bechedaw.com team using the details below or send us a message directly.
            </p>

            <ul className="mt-6 space-y-3.5 text-sm text-ink-soft">
              <li className="flex items-start gap-3">
                <FontAwesomeIcon
                  icon={faLocationDot}
                  className="mt-1 h-4 w-4 shrink-0 text-brand"
                />
                <span>
                  <strong className="font-medium text-ink">Address:</strong> {SITE_CONFIG.address}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <FontAwesomeIcon icon={faPhone} className="h-4 w-4 shrink-0 text-brand" />
                <span>
                  <strong className="font-medium text-ink">Phone:</strong> {SITE_CONFIG.phone}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <FontAwesomeIcon icon={faEnvelope} className="h-4 w-4 shrink-0 text-brand" />
                <span>
                  <strong className="font-medium text-ink">Email:</strong> {SITE_CONFIG.email}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <FontAwesomeIcon icon={faClock} className="h-4 w-4 shrink-0 text-brand" />
                <span>
                  <strong className="font-medium text-ink">Support Hours:</strong> Sat – Thu, 9:00
                  AM – 6:00 PM
                </span>
              </li>
            </ul>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name *"
                  aria-label="Your Name"
                  className="h-11 w-full rounded-[2px] border border-border bg-surface-gray/50 px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand focus:bg-surface"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  aria-label="Email Address"
                  className="h-11 w-full rounded-[2px] border border-border bg-surface-gray/50 px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand focus:bg-surface"
                />
              </div>

              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                aria-label="Subject"
                className="h-11 w-full rounded-[2px] border border-border bg-surface-gray/50 px-3.5 text-sm text-ink outline-none transition-colors focus:border-brand focus:bg-surface"
              />

              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Your Message *"
                aria-label="Your Message"
                className="w-full rounded-[2px] border border-border bg-surface-gray/50 p-3.5 text-sm text-ink outline-none transition-colors focus:border-brand focus:bg-surface"
              />

              <Button type="submit" size="lg">
                Send Message
              </Button>
            </form>
          </div>

          <div className="lg:col-span-6">
            <div className="h-[420px] w-full overflow-hidden border border-border bg-surface-gray lg:h-full lg:min-h-[480px]">
              <iframe
                title="Bechedaw.com Dhaka Location Map"
                src="https://www.openstreetmap.org/export/embed.html?bbox=90.3520%2C23.7320%2C90.3980%2C23.7640&layer=mapnik&marker=23.7465%2C90.3760"
                className="h-full w-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
