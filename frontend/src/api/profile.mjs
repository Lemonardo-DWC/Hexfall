// Profile API requests

// Get the current user's profile
export async function getMyProfile() {
    const response = await fetch("/api/profile/me/");

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}

// Update the current user's profile
export async function updateMyProfile(profile) {
    const response = await fetch("/api/profile/me/", {
        method: "PATCH",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(profile)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}

// Upload a profile avatar
export async function uploadAvatar(file) {
    const formData = new FormData();
    formData.append("avatar", file);

    const response = await fetch("/api/profile/me/avatar/", {
        method: "PUT",
        body: formData
    });

    if (response.status == 413) {
        throw new Error('avatar file size is too large (max 5MB)');
    }

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}

// Delete the current user's avatar
export async function deleteAvatar() {
    const response = await fetch("/api/profile/me/avatar/", {method: "DELETE"});

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}
