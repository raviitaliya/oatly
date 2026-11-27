import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import AddToCard from "@/pages/AddToCard";
import AddToCardBtn from "./ui/AddToCardBtn";
import { useProductStore } from "@/store/Store";
import { Link } from "react-router-dom";
import { LockKeyhole, LockKeyholeOpen } from "lucide-react";
import PropTypes from "prop-types";

export default function Cart({
  isbuttonclick,
  variant,
  disabled = false,
  label,
}) {

  const { closeAddToCart, user } = useProductStore();
  return (
    <Sheet onOpenChange={(open) => !open && closeAddToCart()}>
      <SheetTrigger asChild>
        <AddToCardBtn
          onClick={isbuttonclick}
          variant={variant}
          disabled={disabled}
          label={label}
        />
      </SheetTrigger>
      <SheetContent className="!w-full sm:!w-full md:!w-[740px] lg:!w-[700px] flex h-full min-h-0 flex-col">
        <SheetHeader>
          <SheetTitle>
            <div className="flex items-center gap-3">
              <div>
                <svg width="20" height="18" viewBox="0 0 20 18">
                  <path
                    d="M3 1h14l1 16H2L3 1z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  ></path>
                  <path
                    d="M7 4v0a3 3 0 003 3v0a3 3 0 003-3v0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  ></path>
                </svg>
              </div>
              <div>
                <p>ITEMS</p>
              </div>
            </div>
          </SheetTitle>
          <hr className="border-t border-gray-300 my-4" />
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <AddToCard />
        </div>

        <SheetFooter className="w-full shrink-0 border-t border-gray-300 bg-black p-4 text-white">
          <div className="w-full">
            <div className="mx-auto w-full max-w-4xl text-center">
              <Link
                to="/checkout"
                onClick={closeAddToCart}
                className="flex w-full items-center justify-center gap-3 rounded bg-black py-3 text-center text-lg font-font1 text-white hover:bg-[#c8c8c8] hover:text-black sm:text-[22px]"
              >
                {!user ? (
                  <LockKeyhole size={18} strokeWidth={3} />
                ) : (
                  <LockKeyholeOpen size={18} strokeWidth={3} />
                )}{" "}
                CHECKOUT
              </Link>
            </div>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

Cart.propTypes = {
  isbuttonclick: PropTypes.func,
  variant: PropTypes.string.isRequired,
  disabled: PropTypes.bool,
  label: PropTypes.string,
};
