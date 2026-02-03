import MenuDropdown from "./MenuDropdown";

export default function TopBar({ nombre }: { nombre: string }) {
  return (
    <div className="bg-white/10 border-b border-white/10 px-6 py-4 flex justify-between items-center">
      <div>
        <div className="text-sm text-white/60">Bienvenido</div>
        <div className="font-semibold">{nombre}</div>
      </div>
      <MenuDropdown />
    </div>
  );
}
