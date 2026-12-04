import React from 'react';
import { Route, Redirect } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/reducers';
import Layout from '../Layout/Layout';

interface PrivateRouteProps {
  component: React.ComponentType<Record<string, unknown>>;
  path: string;
  exact?: boolean;
  requireAdmin?: boolean;
}

const PrivateRoute: React.FC<PrivateRouteProps> = ({
  component: Component,
  requireAdmin = false,
  ...rest
}) => {
  const { userInfo } = useSelector((state: RootState) => state.auth);

  return (
    <Route
      {...rest}
      render={(props) => {
        if (!userInfo) {
          return <Redirect to="/login" />;
        }
        if (requireAdmin && userInfo.role !== "ADMIN") {
          return <Redirect to="/" />;
        }
        return (
          <Layout>
            <Component {...props} />
          </Layout>
        );
      }}
    />
  );
};

export default PrivateRoute;
