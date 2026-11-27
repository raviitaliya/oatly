import { FaShoppingCart } from "react-icons/fa";
import PropTypes from "prop-types";
import { Button } from "./button";
import { useProductStore } from "@/store/Store";

function AddToCardBtn({
  onClick,
  variant,
  disabled = false,
  label = "Add To Cart",
  ...props
}) {
  const { cart } = useProductStore();

  if (variant == "default") {
    return (
      <button
        {...props}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="bg-black hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed text-white text-[22px] font-font1 text-pretty w-64 py-1 rounded"
      >
        {label}
      </button>
    );
  }

  if (variant === "navbar") {
    return (
      <Button
        {...props}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="cursor-hand p-2"
      >
        <FaShoppingCart size={20} />
        <span className="absolute -top-2 -right-2 bg-[#c8c8c8] text-black text-xs rounded-full h-5 w-5 flex items-center justify-center cursor-pointer">
          {cart.length}
        </span>
      </Button>
    );
  }
}

AddToCardBtn.propTypes = {
  onClick: PropTypes.func,
  variant: PropTypes.oneOf(["default", "navbar"]).isRequired,
  disabled: PropTypes.bool,
  label: PropTypes.string,
};

export default AddToCardBtn;
