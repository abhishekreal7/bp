import type { SVGProps } from "react";

export function BidapestMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={30}
      height={30}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient id="bidapest-upper" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#5B6475" />
          <stop offset=".55" stopColor="#242A36" />
          <stop offset="1" stopColor="#101522" />
        </linearGradient>
        <linearGradient id="bidapest-lower" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#303848" />
          <stop offset="1" stopColor="#090B10" />
        </linearGradient>
      </defs>
      <path
        fill="url(#bidapest-upper)"
        fillRule="evenodd"
        d="M3 7.3Q3 5.8 4.5 5.3L17 1.5C28 -2 32 12 22 15.5L3 22ZM10 10V14L18.5 11C21.3 10 20.3 6.7 17.5 7.6Z"
      />
      <path
        fill="url(#bidapest-lower)"
        fillRule="evenodd"
        d="M3 24.5L24.7 16.6C32 19.5 30 30.5 20 30.5H5Q3 30.5 3 28.5ZM10.5 25.5H19C22.7 25.5 22.5 21.2 19.5 22.2Z"
      />
    </svg>
  );
}

