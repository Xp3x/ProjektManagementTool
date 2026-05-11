import axios from 'axios';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const data = error.response?.data;
    const validationMessages = collectValidationMessages(data);

    const message =
      validationMessages.length > 0
        ? validationMessages.join('\n')
        : data?.message || data?.error || error.message || 'Unexpected API error';

    return Promise.reject(
      Object.assign(new Error(message), {
        status: error.response?.status,
        details: data,
      }),
    );
  },
);

function collectValidationMessages(data) {
  if (!data || typeof data !== 'object') {
    return [];
  }

  if (Array.isArray(data)) {
    return data.flatMap((item) => collectValidationMessages(item));
  }

  const directMessages = Object.entries(data).flatMap(([field, value]) => {
    if (field === 'timestamp' || field === 'status' || field === 'path') {
      return [];
    }

    if (typeof value === 'string') {
      return [`${field}: ${value}`];
    }

    if (Array.isArray(value)) {
      return value.flatMap((item) => {
        if (typeof item === 'string') {
          return [`${field}: ${item}`];
        }

        return collectValidationMessages(item);
      });
    }

    return [];
  });

  const nestedMessages = ['errors', 'fieldErrors', 'violations'].flatMap((key) => {
    const value = data[key];

    if (!Array.isArray(value)) {
      return [];
    }

    return value.flatMap((item) => {
      if (typeof item === 'string') {
        return item;
      }

      const field = item.field || item.property || item.path || item.objectName || 'validation';
      const message = item.defaultMessage || item.message || item.reason;

      return message ? `${field}: ${message}` : collectValidationMessages(item);
    });
  });

  return [...new Set([...directMessages, ...nestedMessages])];
}
