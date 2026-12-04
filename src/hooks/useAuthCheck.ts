import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "../redux/reducers";
import axios from "../helpers/axios";
import { LOGOUT, LOGIN_SUCCESS } from "../redux/constants/authConstants";

export const useAuthCheck = () => {
  const dispatch = useDispatch();
  const { userInfo } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      console.log("Storage event:", e.key, e.newValue);
      if (e.key === "userInfo") {
        if (!e.newValue) {
          console.log("Logging out due to storage event");
          dispatch({ type: LOGOUT });
        } else {
          console.log("Logging in due to storage event");
          dispatch({
            type: LOGIN_SUCCESS,
            payload: JSON.parse(e.newValue),
          });
        }
      }
    };

    const checkAuth = async () => {
      if (userInfo) {
        try {
          const response = await axios.get("/profile/check");
          const freshUser = response.data;
          if (freshUser && freshUser.id) {
            const hasChanged =
              freshUser.role !== userInfo.role ||
              freshUser.admitted !== userInfo.admitted ||
              freshUser.username !== userInfo.username ||
              freshUser.avatar !== userInfo.avatar ||
              freshUser.profileTitle !== userInfo.profileTitle;

            if (hasChanged) {
              const merged = { ...userInfo, ...freshUser };
              localStorage.setItem("userInfo", JSON.stringify(merged));
              dispatch({
                type: LOGIN_SUCCESS,
                payload: merged,
              });
            }
          }
        } catch (error: any) {
          if (
            error.response &&
            (error.response.status === 401 || error.response.status === 403)
          ) {
            localStorage.clear();
            sessionStorage.clear();
            dispatch({ type: LOGOUT });
          }
        }
      }
    };

    window.addEventListener("storage", handleStorageChange);

    checkAuth();

    const interval = setInterval(
      () => {
        console.log("Running periodic auth check");
        checkAuth();
      },
      1 * 60 * 1000
    );

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [userInfo, dispatch]);
};
