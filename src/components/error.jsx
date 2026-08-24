const Error = ({message}) => {
  return (
    <span className="inline-block rounded-full border-2 border-dashed border-max-orange bg-max-orange/10 px-4 py-1.5 text-sm font-bold text-max-orange">
      {message}
    </span>
  );
};

export default Error;
