import type { SVGProps } from 'react';

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <path d="M12 21.9981C17.5228 21.9981 22 17.5209 22 11.9981C22 6.47521 17.5228 1.99805 12 1.99805C6.47715 1.99805 2 6.47521 2 11.9981C2 17.5209 6.47715 21.9981 12 21.9981Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M12 15.998C14.2091 15.998 16 14.2071 16 11.998C16 9.78885 14.2091 7.99805 12 7.99805C9.79086 7.99805 8 9.78885 8 11.998C8 14.2071 9.79086 15.998 12 15.998Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M19 6.99805L17 8.99805" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M5 6.99805L7 8.99805" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}
