import { useProductStore } from "@/store/Store";

function AddToCart() {
  const { cart, removeFromCart, increaseQuantity, decreaseQuantity } = useProductStore();

  return (
    <div className="min-h-full px-4 py-6">
      <div className="mx-auto max-w-4xl">
        {cart.length === 0 ? (
          <p className="text-center text-gray-500">Cart is empty</p>
        ) : (
          cart.map((item) => (
            <div
              key={item.cartItemId || `${item.id}:${item.variantId || ""}`}
              className="my-5 flex flex-col gap-4 border-b border-gray-200 pb-5 sm:flex-row sm:items-start sm:gap-6"
            >
              <img
                src={item.image}
                alt={item.name}
                className="h-24 w-24 rounded object-cover sm:h-36 sm:w-36"
              />
              <div className="min-w-0 flex-1">
                <h2 className="my-2 break-words font-font2">{item.name}</h2>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="w-24 rounded border border-black p-1">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="rounded px-3 font-bold font-font2 disabled:opacity-50"
                        onClick={() => decreaseQuantity(item.id)}
                        disabled={item.quantity <= 1}
                      >
                        -
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase quantity of ${item.name}`}
                        className="rounded px-3 font-semibold font-font2 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => increaseQuantity(item.id)}
                        disabled={
                          Number(item.stock || 0) < 1 ||
                          item.quantity >= Number(item.stock || 0)
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.name} from cart`}
                    onClick={() => removeFromCart(item.id)}
                    className="text-sm text-black/60 underline underline-offset-4"
                  >
                    Remove
                  </button>
                  {Number(item.stock || 0) < 1 && (
                    <p className="text-sm text-red-600">
                      Currently out of stock
                    </p>
                  )}
                </div>
                <p className="mt-3 font-semibold">
                  <span className="pr-1">₹</span>
                  {Number(item.totalPrice || 0).toFixed(2)}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default AddToCart;
