
export const logout = () => {
  sessionStorage.removeItem("adminToken");
  sessionStorage.removeItem("adminUser");

  window.location.href = "/admin/login";
};
