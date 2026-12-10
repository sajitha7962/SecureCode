const notFoundHandler = (req, res) => {
    res.status(404).json({ message: 'Route not found' });
};

const errorHandler = (err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ message: 'Invalid JSON payload' });
    }

    if (process.env.NODE_ENV !== 'test') {
        console.error(err.message);
    }

    const statusCode = err.status || err.statusCode || 500;
    const message = statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : (err.message || 'Internal server error');

    res.status(statusCode).json({ message });
};

module.exports = {
    notFoundHandler,
    errorHandler
};
