export const productCategories = [
  { slug: "plumber", label: "Plumbing supplies" },
  { slug: "sanitary", label: "Sanitary ware" },
  { slug: "paint", label: "Paint" },
  { slug: "carpenter", label: "Wood and plywood" },
  { slug: "furniture", label: "Furniture" },
  { slug: "construction", label: "Construction materials" },
  { slug: "electrical", label: "Electrical" },
  { slug: "steel-works", label: "Steel works" },
  { slug: "marble", label: "Marble and stone" },
  { slug: "machinery", label: "Machinery" },
];

export const serviceCategories = [
  { slug: "marble", label: "Marble worker" },
  { slug: "plumber", label: "Plumber" },
  { slug: "painter", label: "Painter" },
  { slug: "carpenter", label: "Carpenter" },
  { slug: "interior-designer", label: "Interior designer" },
  { slug: "constructor", label: "Constructor" },
  { slug: "electrician", label: "Electrician" },
];

export const categoryLabel = (kind, slug) => {
  const options = kind === "service" ? serviceCategories : productCategories;
  return options.find((category) => category.slug === slug)?.label || slug;
};
