import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Sadece path değiştiğinde en üste kaydır (Arama yaparken zıplamasın)
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}
