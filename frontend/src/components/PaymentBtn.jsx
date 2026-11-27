import PropTypes from "prop-types";

function PaymentBtn({ amount, onClick, disabled = false }) {
  return (
    <div>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="bg-[#c8c8c8] hover:bg-[#ebe5e5] disabled:cursor-not-allowed disabled:opacity-50 mt-2 text-[25px] text-black font-font1 text-pretty w-64 rounded"
      >
        Checkout  ₹{amount}
      </button>
    </div>
  );
}

PaymentBtn.propTypes = {
  amount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  onClick: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

export default PaymentBtn;
