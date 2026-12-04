import axios from "axios";
import store from "../redux/store";
import { LOGOUT } from "../redux/constants/authConstants";

axios.defaults.withCredentials = true;
axios.defaults.baseURL =
  process.env.REACT_APP_BACKEND_URL || "https://blog-backend.akashramesh.in";

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    if (
      error.response &&
      (status === 401 || (status === 403 && requestUrl.includes("/profile/check")))
    ) {
      clearSession();
      store.dispatch({ type: LOGOUT });
    }
    return Promise.reject(error);
  },
);

function clearSession() {
  sessionStorage.clear();
  localStorage.clear();
}

export default axios;
