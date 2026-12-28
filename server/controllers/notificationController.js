
import Notification from "../models/Notification.js";

export const getNotifications = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);

    const requestedLimit = parseInt(req.query.limit) || 10;
    const limit = requestedLimit === 20 ? 20 : 10;

    const filter = req.query.filter || "all";

    if (!["all", "read", "unread"].includes(filter)) {
      return res.status(400).json({
        message: "Invalid notification filter.",
      });
    }

    const query = {
      recipient: req.user.id,
    };

    if (filter === "read") {
      query.isRead = true;
    } else if (filter === "unread") {
      query.isRead = false;
    }

    const totalNotifications = await Notification.countDocuments(query);
    const skip = (page - 1) * limit;

   
    const notifications = await Notification.find(query)
      .populate("sender", "name")
      .populate("relatedAssessment", "title")
      .sort({ createdAt: -1 })
      .skip(skip) 
      .limit(limit);

    const totalPages = Math.ceil(totalNotifications / limit);

    res.status(200).json({
      notifications,
      pagination: {
        currentPage: page,
        limit,
        totalNotifications,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      {
        _id: req.params.id,
        recipient: req.user.id,
      },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    res.status(200).json({ notification });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      {
        recipient: req.user.id,
        isRead: false,
      },
      { isRead: true }
    );

    res.status(200).json({
      message: "All notifications marked as read.",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
