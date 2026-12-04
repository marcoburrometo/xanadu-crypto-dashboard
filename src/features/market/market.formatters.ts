const priceFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
});

const changeFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

const priceChangeFormat = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
  signDisplay: 'exceptZero',
});

const compactVolumeFormat = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const fullVolumeFormat = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 20,
});

export const formatPrice = (value: number) => priceFormat.format(value);

export const formatChange = (value: number) => `${changeFormat.format(value)}%`;

export const formatPriceChange = (value: number) =>
  priceChangeFormat.format(value);

export const formatVolume = (value: number) =>
  compactVolumeFormat.format(value);

export const formatFullVolume = (value: number) =>
  fullVolumeFormat.format(value);
