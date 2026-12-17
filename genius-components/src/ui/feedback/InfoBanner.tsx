import type { ReactElement } from 'react';

export interface InfoBannerProps {
  items: string[];
  title?: string;
}

export const InfoBanner = ({
  items,
  title,
}: InfoBannerProps): ReactElement | null => {
  if (items.length === 0) return null;

  return (
    <div className="rounded-sm bg-info-bg px-6 py-5 text-base leading-[1.6] text-info-text">
      {title && <h4 className="mx-0 mt-0 mb-[0.35rem] text-base">{title}</h4>}
      <ul className="m-0 pl-6">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
};
