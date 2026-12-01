import {
  View,
  Text,
  Image,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import Card from "../components/Card";
import { colors, fonts } from "../constants/theme";
import useAuth from "../hooks/useAuth";
import * as ImagePicker from "expo-image-picker";
import { updateUserProfile, uploadProfilePhoto } from "../services/userService";
import BrandHeader from "../components/BrandHeader";

export default function EditProfileScreen({ navigation, route }) {
  const { name, photoURL, city, country, bio } = route.params;

  const [editedName, setEditedName] = useState(name || "");
  const [editedCity, setEditedCity] = useState(city || "");
  const [editedCountry, setEditedCountry] = useState(country || "");
  const [editedBio, setEditedBio] = useState(bio || "");
  const [selectedImage, setSelectedImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const { user } = useAuth();

  const handleSave = async () => {
    try {
      setSaving(true);

      let newPhotoURL = photoURL;

      if (selectedImage) {
        newPhotoURL = await uploadProfilePhoto(user.id, selectedImage);
      }

      await updateUserProfile(user.id, {
        name: editedName.trim(),
        city: editedCity.trim(),
        country: editedCountry.trim(),
        bio: editedBio.trim(),
        photoURL: newPhotoURL,
      });

      navigation.goBack();
    } catch (error) {
      console.error("Error updating profile:", error);
    } finally {
      setSaving(false);
    }
  };
  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permission required", "We need access to your gallery.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };
  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.pageTitle}>Edit Profile</Text>
        </View>

        <TouchableOpacity onPress={pickImage} style={styles.avatarContainer}>
          {selectedImage || photoURL ? (
            <Image
              source={{ uri: selectedImage || photoURL }}
              style={styles.avatar}
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={45} color={colors.textMuted} />
            </View>
          )}

          <View style={styles.cameraIcon}>
            <Ionicons name="camera" size={17} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <Text style={styles.photoHint}>Tap to change profile photo</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full name</Text>
            <Card>
              <TextInput
                style={styles.input}
                value={editedName}
                onChangeText={setEditedName}
                placeholder="Enter your name"
              />
            </Card>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>City</Text>
            <Card>
              <TextInput
                style={styles.input}
                value={editedCity}
                onChangeText={setEditedCity}
                placeholder="Enter your city"
              />
            </Card>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Country</Text>
            <Card>
              <TextInput
                style={styles.input}
                value={editedCountry}
                onChangeText={setEditedCountry}
                placeholder="Enter your country"
              />
            </Card>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About Me</Text>

          <Card>
            <TextInput
              style={styles.bioInput}
              value={editedBio}
              onChangeText={setEditedBio}
              placeholder="Tell us something about yourself..."
              multiline
              textAlignVertical="top"
            />
          </Card>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>Save changes</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F3F5F4",
  },
  content: {
    padding: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    marginBottom: 28,
  },
  pageTitle: {
    fontSize: 24,
    fontFamily: fonts.bold,
    color: colors.text,
  },

  avatarContainer: {
    position: "relative",
    alignSelf: "center",
    marginBottom: 10,
  },
  avatar: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#E0E0E0",
  },
  avatarPlaceholder: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: "#E0E0E0",
    alignItems: "center",
    justifyContent: "center",
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#F3F5F4",
  },
  photoHint: {
    textAlign: "center",
    fontSize: 12,
    color: colors.textMuted,
    fontFamily: fonts.regular,
    marginBottom: 32,
  },

  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 19,
    fontFamily: fonts.bold,
    color: "#222222",
    marginBottom: 18,
  },
  inputGroup: {
    marginBottom: 18,
  },
  inputLabel: {
    fontSize: 13,
    fontFamily: fonts.medium,
    color: colors.textMuted,
    marginBottom: 8,
    marginLeft: 2,
  },
  input: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.text,
    padding: 0,
    minHeight: 24,
  },
  bioInput: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.text,
    fontFamily: fonts.regular,
    padding: 0,
    minHeight: 110,
    textAlignVertical: "top",
  },

  saveButton: {
    backgroundColor: colors.primary,
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
    marginBottom: 30,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontFamily: fonts.bold,
  },
  safeArea: {
    flex: 1,
    backgroundColor: "#F3F5F4",
  },
});
