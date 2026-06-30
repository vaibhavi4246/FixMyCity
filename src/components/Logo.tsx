import React from "react";

export const Logo: React.FC<React.SVGProps<SVGSVGElement>> = (props) => {
  return (
    <svg
      viewBox="0 0 40 40"
      width="40"
      height="40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      {/* Rounded Shield Outline */}
      <path
        d="M 20 6 L 32 10 V 20 C 32 28 20 34 20 34 C 20 34 8 28 8 20 V 10 Z"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {/* Simple Centered Map-pin Silhouette */}
      <path
        d="M20 13c-1.9 0-3.5 1.6-3.5 3.5 0 3 3.5 7 3.5 7s3.5-4 3.5-7c0-1.9-1.6-3.5-3.5-3.5zm0 4.8c-.7 0-1.3-.6-1.3-1.3s.6-1.3 1.3-1.3 1.3.6 1.3 1.3-.6 1.3-1.3 1.3z"
        fill="var(--primary)"
      />
    </svg>
  );
};

export default Logo;
