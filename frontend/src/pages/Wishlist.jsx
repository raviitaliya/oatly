import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useProductStore } from "@/store/Store";
import ProductCard from "./ProductCard";
import Error from "./Error";

function Wishlist() {
  const {
    user,
    wishlist,
    fetchWishlist,
    removeFromWishlist,
    addToCart,
  } = useProductStore();

  useEffect(() => {
    if (user?.role === "user") fetchWishlist();
  }, [user, fetchWishlist]);

  if (user?.role !== "user") {
    return <Error msg="Sign in to view your wishlist." />;
  }

  return (
    <main className="min-h-screen bg-gray-100 px-4 pb-16 pt-28">
      <h1 className="mb-8 text-center text-4xl font-bold font-font1">
        Your Wishlist
      </h1>
      {wishlist.length === 0 ? (
        <p className="text-center font-font2 text-gray-600">
          You have not saved any products yet.
        </p>
      ) : (
        <div className="flex flex-wrap justify-center gap-8">
          {wishlist.map((product) => {
            const productId = String(product?._id || product);
            const name = product?.productname || product?.name || "Product";
            const price = product?.sellingPrice ?? product?.price ?? 0;
            const stock = Number(product?.stock || 0);

            return (
              <article
                key={productId}
                className="w-full max-w-[280px] rounded bg-white p-4 shadow-sm"
              >
                <Link
                  to={`/our-products/${String(product?.category || "")
                    .replace(/\s+/g, "-")
                    .toLowerCase()}/${productId}`}
                >
                  <ProductCard
                    imageUrl={product?.image || product?.gallery?.[0]}
                    price={price}
                    name={name}
                  />
                </Link>
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={stock < 1}
                    onClick={() =>
                      addToCart({
                        id: productId,
                        name,
                        price,
                        image: product?.image || product?.gallery?.[0] || "",
                        stock,
                      })
                    }
                    className="rounded bg-black px-4 py-2 font-font2 text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {stock > 0 ? "Add to cart" : "Out of stock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(productId)}
                    className="py-1 font-font2 text-sm underline underline-offset-4"
                  >
                    Remove from wishlist
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default Wishlist;
