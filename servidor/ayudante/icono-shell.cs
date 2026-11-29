// Icono de un elemento del shell (archivo o app del menú Inicio) a 256 px con transparencia.
// Lo usan icono-programa.ps1 y apps-iconos.ps1. Código fijo: nunca lleva texto del usuario.
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class IconoCompas {
  [StructLayout(LayoutKind.Sequential)]
  struct Tam { public int cx; public int cy; }

  [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IShellItemImageFactory { [PreserveSig] int GetImage(Tam tam, int opciones, out IntPtr hbm); }

  [DllImport("shell32.dll", CharSet = CharSet.Unicode, PreserveSig = false)]
  static extern void SHCreateItemFromParsingName(string ruta, IntPtr bc, [MarshalAs(UnmanagedType.LPStruct)] Guid riid,
    [MarshalAs(UnmanagedType.Interface)] out IShellItemImageFactory item);

  [DllImport("gdi32.dll")]
  static extern bool DeleteObject(IntPtr obj);

  // SIIGBF_BIGGERSIZEOK | SIIGBF_ICONONLY: el icono, nunca una miniatura del contenido.
  public static Bitmap Obtener(string ruta, int lado) {
    IShellItemImageFactory f;
    SHCreateItemFromParsingName(ruta, IntPtr.Zero, typeof(IShellItemImageFactory).GUID, out f);
    IntPtr hbm;
    int hr = f.GetImage(new Tam { cx = lado, cy = lado }, 0x1 | 0x4, out hbm);
    if (hr != 0) Marshal.ThrowExceptionForHR(hr);
    try { return ConTransparencia(hbm); } finally { DeleteObject(hbm); }
  }

  // Image.FromHbitmap pierde el canal alfa: se copian los bits tal cual en un mapa ARGB.
  static Bitmap ConTransparencia(IntPtr hbm) {
    using (Bitmap b = Image.FromHbitmap(hbm)) {
      Rectangle r = new Rectangle(0, 0, b.Width, b.Height);
      BitmapData d = b.LockBits(r, ImageLockMode.ReadOnly, b.PixelFormat);
      try {
        if (Image.GetPixelFormatSize(b.PixelFormat) != 32) return new Bitmap(b);
        using (Bitmap a = new Bitmap(d.Width, d.Height, d.Stride, PixelFormat.Format32bppArgb, d.Scan0)) {
          bool hayAlfa = false;
          for (int y = 0; y < a.Height && !hayAlfa; y += 4) for (int x = 0; x < a.Width; x += 4) if (a.GetPixel(x, y).A != 0) { hayAlfa = true; break; }
          return hayAlfa ? new Bitmap(a) : new Bitmap(b);
        }
      } finally { b.UnlockBits(d); }
    }
  }
}
