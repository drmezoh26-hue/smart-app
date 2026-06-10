import { LocaleLink } from '../lib/link';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className='mt-20 border-(--line) border-t bg-linear-to-b from-white to-(--bg-secondary) px-4 pt-12 pb-8'>
      <div className='page-wrap mx-auto max-w-7xl'>
        {/* Main Footer Content */}
        <div className='grid grid-cols-1 gap-8 md:grid-cols-4 lg:grid-cols-5'>
          {/* Brand Section */}
          <div className='md:col-span-1 lg:col-span-2'>
            <h3 className='mb-4 font-bold text-(--sea-ink) text-xl'>Smart Clinic</h3>
            <p className='mb-4 text-(--sea-ink-soft) text-sm'>
              Comprehensive pediatric care management for modern clinics. Making child healthcare smarter, faster, and
              more accessible.
            </p>
            <div className='flex gap-3'>
              <a
                aria-label='Follow on X'
                className='rounded-lg p-2 text-(--sea-ink-soft) transition-all hover:scale-105 hover:bg-(--link-bg-hover) hover:text-(--sea-ink)'
                href='https://x.com/smartclinic'
                rel='noreferrer'
                target='_blank'
              >
                <svg
                  className='h-5 w-5'
                  fill='currentColor'
                  viewBox='0 0 24 24'
                >
                  <title>X</title>
                  <path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
                </svg>
              </a>
              <a
                aria-label='GitHub Repository'
                className='rounded-lg p-2 text-(--sea-ink-soft) transition-all hover:scale-105 hover:bg-(--link-bg-hover) hover:text-(--sea-ink)'
                href='https://github.com/smartclinic'
                rel='noreferrer'
                target='_blank'
              >
                <svg
                  className='h-5 w-5'
                  fill='currentColor'
                  viewBox='0 0 24 24'
                >
                  <title>GitHub</title>
                  <path d='M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.108-.775.418-1.305.762-1.604-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.192.69.8.57 4.765-1.587 8.2-6.08 8.2-11.386 0-6.627-5.373-12-12-12z' />
                </svg>
              </a>
              <a
                aria-label='LinkedIn'
                className='rounded-lg p-2 text-(--sea-ink-soft) transition-all hover:scale-105 hover:bg-(--link-bg-hover) hover:text-(--sea-ink)'
                href='https://linkedin.com/company/smartclinic'
                rel='noreferrer'
                target='_blank'
              >
                <svg
                  className='h-5 w-5'
                  fill='currentColor'
                  viewBox='0 0 24 24'
                >
                  <title>LinkedIn</title>
                  <path d='M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451c.979 0 1.771-.773 1.771-1.729V1.729C24 .774 23.204 0 22.225 0z' />
                </svg>
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className='mb-4 font-semibold text-(--sea-ink)'>Quick Links</h4>
            <ul className='space-y-2 text-(--sea-ink-soft) text-sm'>
              <li>
                <LocaleLink to='/services'>
                  <span className='transition-colors hover:text-primary'>Services</span>
                </LocaleLink>
              </li>
              <li>
                <LocaleLink to='/about'>
                  <span className='transition-colors hover:text-primary'>About Us</span>
                </LocaleLink>
              </li>
              <li>
                <LocaleLink to='/sign-in'>
                  <span className='transition-colors hover:text-primary'>Sign In</span>
                </LocaleLink>
              </li>
              <li>
                <LocaleLink to='/sign-up'>
                  <span className='transition-colors hover:text-primary'>Sign Up</span>
                </LocaleLink>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className='mb-4 font-semibold text-(--sea-ink)'>Resources</h4>
            <ul className='space-y-2 text-(--sea-ink-soft) text-sm'>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/blog'
                >
                  Blog
                </a>
              </li>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/support'
                >
                  Support
                </a>
              </li>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/api'
                >
                  API Reference
                </a>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className='mb-4 font-semibold text-(--sea-ink)'>Legal</h4>
            <ul className='space-y-2 text-(--sea-ink-soft) text-sm'>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/privacy'
                >
                  Privacy Policy
                </a>
              </li>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/terms'
                >
                  Terms of Service
                </a>
              </li>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/hipaa'
                >
                  HIPAA Compliance
                </a>
              </li>
              <li>
                <a
                  className='transition-colors hover:text-primary'
                  href='/cookies'
                >
                  Cookie Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Newsletter Section */}
        <div className='mt-12 border-(--line) border-t pt-8'>
          <div className='flex flex-col items-center justify-between gap-4 md:flex-row'>
            <div>
              <h4 className='font-semibold text-(--sea-ink)'>Stay Updated</h4>
              <p className='text-(--sea-ink-soft) text-sm'>Get the latest pediatric care insights and updates</p>
            </div>
            <form
              className='flex gap-2'
              onSubmit={e => e.preventDefault()}
            >
              <input
                aria-label='Email for newsletter'
                className='rounded-lg border border-(--line) bg-white px-4 py-2 text-(--sea-ink) text-sm placeholder:text-(--sea-ink-soft) focus:outline-none focus:ring-2 focus:ring-primary'
                placeholder='Enter your email'
                type='email'
              />
              <button
                className='rounded-lg bg-primary px-4 py-2 font-medium text-sm text-white transition-all hover:scale-105 hover:opacity-90'
                type='submit'
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>

        {/* Copyright Section */}
        <div className='mt-8 flex flex-col items-center justify-between gap-4 border-(--line) border-t pt-8 text-center sm:flex-row sm:text-left'>
          <p className='text-(--sea-ink-soft) text-sm'>&copy; {year} Smart Clinic. All rights reserved.</p>
          <p className='text-(--sea-ink-soft) text-sm'>Making pediatric care smarter, one child at a time. 👶</p>
        </div>
      </div>
    </footer>
  );
}
