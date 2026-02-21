const ErrorDisplay = ({ error, title = 'Error' }) => {
  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <div className="text-red-600 text-5xl mb-4">⚠️</div>
        <h2 className="text-xl font-bold text-red-800 mb-2">{title}</h2>
        <p className="text-red-700">{error}</p>
      </div>
    </div>
  );
};

export default ErrorDisplay;
