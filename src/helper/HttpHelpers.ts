export const isSuccessStatus = (status: number): boolean => {
    return status >= 200 && status < 300;
};

export const isClientError = (status: number): boolean => {
    return status >= 400 && status < 500;
};

export const isServerError = (status: number): boolean => {
    return status >= 500 && status < 600;
};