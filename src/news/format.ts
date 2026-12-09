const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
export const formatNewsDate = (ms: number) => date.format(new Date(ms));
