import React from "react";
import { getAllProducts } from "@/data/products";
import { BloopShowroomHome } from "@/components/pages/BloopShowroomHome";

export default function BloopHomePage() {
  const products = getAllProducts();
  return <BloopShowroomHome products={products} />;
}
