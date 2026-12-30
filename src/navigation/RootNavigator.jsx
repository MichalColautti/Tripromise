import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ActivityIndicator, View, StyleSheet } from "react-native";

import { colors } from "../constants/theme";
import useAuth from "../hooks/useAuth";
import HomeScreen from "../screens/HomeScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ResetLinkSentScreen from "../screens/auth/ResetLinkSentScreen";
import InviteFriendsScreen from "../screens/trip/InviteFriendsScreen";
import TripDetailsScreen from "../screens/trip/TripDetailsScreen";
import ExpensesScreen from "../screens/trip/ExpensesScreen";
import ExpenseFormScreen from "../screens/trip/ExpenseFormScreen";
import ExpenseDetailsScreen from "../screens/trip/ExpenseDetailsScreen";
import EditTripScreen from "../screens/trip/EditTripScreen";
import MainTabNavigator from "./MainTabNavigator";
import EditProfileScreen from "../screens/EditProfileScreen";
import ProfileScreen from "../screens/ProfileScreen";
import PastTripsScreen from "../screens/PastTripsScreen";
import PastTripDetailsScreen from "../screens/PastTripDetailsScreen";
import AddReviewScreen from "../screens/AddReviewScreen";
import NotificationsScreen from "../screens/NotificationsScreen";

const Stack = createNativeStackNavigator();

const screenOptions = {
  headerShown: false,
  contentStyle: { backgroundColor: colors.background },
};

export default function RootNavigator() {
  const { user, authLoading } = useAuth();
  if (authLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return (
    <Stack.Navigator screenOptions={screenOptions}>
      {user ? (
        <>
          <Stack.Screen name="Main" component={MainTabNavigator} />
          <Stack.Screen name="TripDetails" component={TripDetailsScreen} />
          <Stack.Screen name="Expenses" component={ExpensesScreen} />
          <Stack.Screen name="ExpenseForm" component={ExpenseFormScreen} />
          <Stack.Screen name="ExpenseDetails" component={ExpenseDetailsScreen} />
          <Stack.Screen name="EditTrip" component={EditTripScreen} />
          <Stack.Screen
            name="PastTripDetails"
            component={PastTripDetailsScreen}
          />
          <Stack.Screen
            name="InviteFriends"
            component={InviteFriendsScreen}
            options={{ presentation: "modal" }}
          />
          <Stack.Screen name="UserProfile" component={ProfileScreen} />
          <Stack.Screen name="EditProfile" component={EditProfileScreen} />
          <Stack.Screen name="PastTrips" component={PastTripsScreen} />
          <Stack.Screen name="AddReview" component={AddReviewScreen} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
          <Stack.Screen
            name="ForgotPassword"
            component={ForgotPasswordScreen}
          />
          <Stack.Screen name="ResetLinkSent" component={ResetLinkSentScreen} />
        </>
      )}
    </Stack.Navigator>
  );
}
const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
});
