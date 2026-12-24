const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const formatDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getValidDateKey = (input) => {
  if (typeof input === "string" && DATE_REGEX.test(input.trim())) {
    const trimmed = input.trim();
    const parsed = new Date(`${trimmed}T00:00:00`);
    if (!Number.isNaN(parsed.getTime()) && formatDateKey(parsed) === trimmed) {
      return trimmed;
    }
  }
  return formatDateKey();
};

const getDayBounds = (dateKey) => {
  const start = new Date(`${dateKey}T00:00:00.000`);
  const end = new Date(`${dateKey}T23:59:59.999`);
  return { start, end };
};

module.exports = {
  DATE_REGEX,
  formatDateKey,
  getValidDateKey,
  getDayBounds
};
