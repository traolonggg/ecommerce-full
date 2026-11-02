const brands = [
  { name: "Apple" },
  { name: "Samsung" },
  { name: "Sony" },
  { name: "Dell" },
  { name: "ASUS" },
  { name: "LG" },
]

export function BrandLogos() {
  return (
    <section className="py-12 lg:py-16 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <div className="flex flex-wrap items-center justify-center gap-8 lg:gap-16">
          {brands.map((brand, index) => (
            <div 
              key={index}
              className="flex items-center justify-center opacity-40 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <span className="text-xl lg:text-2xl font-bold tracking-tight text-foreground">
                {brand.name}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
