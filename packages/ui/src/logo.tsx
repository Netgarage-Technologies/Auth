import React from "react";

export interface LogoProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

export function Logo({
  size = 24,
  className,
  fill = "#FF5810",
  ...props
}: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1815 2096"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      {...props}
    >
      <path
        d="M1815 1572V524L1361.25 262V1572L907.5 0L0 524V1572L453.75 1834V524L907.5 2096L1815 1572Z"
        fill={fill}
      />
    </svg>
  );
}

export const NetGarageLogo = Logo;
