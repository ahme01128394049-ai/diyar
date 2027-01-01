
import { useState, useEffect, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'
import { supabase, supabaseUrl, supabaseKey } from './supabase'
import * as tus from 'tus-js-client'
import governoratesData from '../data/governorates.json'
import centersData from '../data/center_govs.json'
import citiesData from '../data/city_centers.json'
const governorates = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الدقهلية',
  'الشرقية',
  'الغربية',
  'المنوفية',
  'البحيرة',
 'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'شمال سيناء',
  'جنوب سيناء',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح'
]

const properties = []
const readImages = (files) => {
  return Promise.all(
    Array.from(files).map(file =>
      new Promise((resolve, reject) => {
        const reader = new FileReader()

        reader.onload = () => {
          const img = new Image()

          img.onload = () => {
            const maxSize = 1600
            const scale = Math.min(1, maxSize / Math.max(img.width, img.height))

            const canvas = document.createElement('canvas')
            canvas.width = Math.round(img.width * scale)
            canvas.height = Math.round(img.height * scale)

            const ctx = canvas.getContext('2d')
            ctx.fillStyle = '#fff'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

            canvas.toBlob(blob => {
              if (!blob) {
                reject(new Error('فشل ضغط الصورة'))
                return
              }

              const compressedReader = new FileReader()
              compressedReader.onload = () => resolve(compressedReader.result)
              compressedReader.onerror = reject
              compressedReader.readAsDataURL(blob)
            }, 'image/jpeg', 0.72)
          }

          img.onerror = reject
          img.src = reader.result
        }

        reader.onerror = reject
        reader.readAsDataURL(file)
      })
    )
  )
}
const uploadPropertyImages = async (files, userId) => {
  const uploads = Array.from(files).map(async (file) => {
    const safeName = (file.name || 'image.jpg')
      .replace(/[^a-zA-Z0-9._-]/g, '-')

    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`

    const { error } = await supabase.storage
      .from('property-images')
      .upload(filePath, file, {
        contentType: file.type || 'image/jpeg',
        cacheControl: '31536000',
        upsert: false
      })

    if (error) throw error

    const { data } = supabase.storage
      .from('property-images')
      .getPublicUrl(filePath)

    return data.publicUrl
  })

  return Promise.all(uploads)
}
const dataUrlToBlob = async (dataUrl) => {
  const response = await fetch(dataUrl)
  return response.blob()
}
const readLocalArray = (key) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

const toNumericValue = (value) => {
  const normalized = String(value ?? '').replace(/[\s,٬،]/g, '').replace(/[^0-9.-]/g, '')
  const number = Number(normalized)
  return Number.isFinite(number) ? number : 0
}

const normalizeEgyptianWhatsApp = (value) => {
  const digits = String(value || '').replace(/\D/g, '').replace(/^20/, '').replace(/^0/, '')
  return digits ? `20${digits}` : ''
}

function LocationPicker({ position, onSelect }) {
  useMapEvents({
    click(e) {
      onSelect([e.latlng.lat, e.latlng.lng])
    }
  })

  return position ? (
    <CircleMarker
      center={position}
      radius={9}
      pathOptions={{
        color: '#c9a24b',
        fillColor: '#c9a24b',
        fillOpacity: 0.9
      }}
    />
  ) : null
}

function App() {
  const isSubmittingRef = useRef(false)
const [isSubmitting, setIsSubmitting] = useState(false)
const [officeName, setOfficeName] = useState('')
const [officePhone, setOfficePhone] = useState('')
const [officeAddress, setOfficeAddress] = useState('')
const [officeRequest, setOfficeRequest] = useState(null)
const [submittingOffice, setSubmittingOffice] = useState(false)
 const [user, setUser] = useState(null)
 const [isAdmin, setIsAdmin] = useState(false)
const [showAdminPanel, setShowAdminPanel] = useState(false)
const [adminSearch, setAdminSearch] = useState('')
const [adminActivity, setAdminActivity] = useState([])
const [showAdminActivity, setShowAdminActivity] = useState(false)
const [loadingAdminActivity, setLoadingAdminActivity] = useState(false)
const [officeRequests, setOfficeRequests] = useState([])
const [loadingOfficeRequests, setLoadingOfficeRequests] = useState(false)
const [showOfficeRequests, setShowOfficeRequests] = useState(false)
const [processingOfficeRequest, setProcessingOfficeRequest] = useState(null)
const [paymentOrders, setPaymentOrders] = useState([])
const [loadingPaymentOrders, setLoadingPaymentOrders] = useState(false)
const [showPaymentOrders, setShowPaymentOrders] = useState(false)
const [processingPaymentOrder, setProcessingPaymentOrder] = useState(null)
const checkAdmin = async (currentUser) => {
  if (!currentUser) {
    setIsAdmin(false)
    return
  }

  const { data, error } = await supabase
    .from('admins')
    .select('user_id')
    .eq('user_id', currentUser.id)
    .maybeSingle()

  setIsAdmin(!error && !!data)
}
const [uploadingAvatar, setUploadingAvatar] = useState(false)
const [showAvatar, setShowAvatar] = useState(false)
const [showAccountSettings, setShowAccountSettings] = useState(false)
const [newName, setNewName] = useState('')
  const [showAuthForm, setShowAuthForm] = useState(false)
const [authMode, setAuthMode] = useState('login')
const [email, setEmail] = useState('')
const [password, setPassword] = useState('')
const [isRecovery, setIsRecovery] = useState(false)
const [newPassword, setNewPassword] = useState('')
const [confirmPassword, setConfirmPassword] = useState('')
const [newEmail, setNewEmail] = useState('')
const [fullName, setFullName] = useState('')
const [phone, setPhone] = useState('')
const [otp, setOtp] = useState('')
const [otpSent, setOtpSent] = useState(false)
  const [selected, setSelected] = useState('كل المحافظات')
  const [purpose, setPurpose] = useState('الكل')
  const [propertySection, setPropertySection] = useState('عقار')
  const [statusFilter, setStatusFilter] = useState('متاح')
  const [search, setSearch] = useState('')
  const [minPrice, setMinPrice] = useState('')
const [maxPrice, setMaxPrice] = useState('')
const [minArea, setMinArea] = useState('')
const [maxArea, setMaxArea] = useState('')
const [sortOrder, setSortOrder] = useState('default')
const [showPropertiesMap, setShowPropertiesMap] = useState(false)
const [favorites, setFavorites] = useState(() => {
  return readLocalArray('diyarFavorites')
})
useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    setUser(session?.user ?? null)
    checkAdmin(session?.user ?? null)

    if (window.location.hash.includes('type=recovery')) {
      setIsRecovery(true)
      setShowAuthForm(true)
    }
  })

  const { data: { subscription } } =
    supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      checkAdmin(session?.user ?? null)

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true)
        setShowAuthForm(true)
      }
    })

  return () => subscription.unsubscribe()
}, [])

useEffect(() => {
  let cancelled = false

  const loadOfficeRequest = async () => {
    if (!user) {
      setOfficeRequest(null)
      setOfficeName('')
      setOfficePhone('')
      setOfficeAddress('')
      return
    }

    const { data, error } = await supabase
      .from('office_requests')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (cancelled) return

    if (error) {
      console.error('خطأ تحميل طلب المكتب:', error.message)
      return
    }

    setOfficeRequest(data || null)

    if (data) {
      setOfficeName(data.office_name || '')
      setOfficePhone(data.phone || '')
      setOfficeAddress(data.address || '')
    }
  }

  loadOfficeRequest()

  return () => {
    cancelled = true
  }
}, [user?.id])
const [showFavorites, setShowFavorites] = useState(false)
const [showMyProperties, setShowMyProperties] = useState(false)
const clearFilters = () => {
  setSelected('كل المحافظات')
  setPurpose('الكل')
  setStatusFilter('متاح')
  setSearch('')
  setMinPrice('')
  setMaxPrice('')
  setMinArea('')
setMaxArea('')
}
const handleAuth = async () => {
  if (!email.trim() || !email.includes('@')) {
    alert('اكتب بريد إلكتروني صحيح')
    return
  }

  if (!password.trim() || password.length < 6) {
    alert('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
    return
  }

  if (authMode === 'signup' && !fullName.trim()) {
    alert('اكتب الاسم بالكامل')
    return
  }

  if (authMode === 'signup') {
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: window.location.origin
      }
    })

    if (error) {
      alert(error.message)
      return
    }

    alert('تم إنشاء الحساب. افتح Gmail واضغط على رابط تأكيد البريد الإلكتروني.')
    setShowAuthForm(false)
  } else {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    })

    if (error) {
      alert(error.message)
      return
    }

    setShowAuthForm(false)
    alert('تم تسجيل الدخول بنجاح')
  }
}

  const [activeProperty, setActiveProperty] = useState(null)
  const [reviewRating, setReviewRating] = useState(0)
const [averageRating, setAverageRating] = useState(0)
const [reviewsCount, setReviewsCount] = useState(0)
const [userRating, setUserRating] = useState(0)
const [loadingReviews, setLoadingReviews] = useState(false)
  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const [previewImages, setPreviewImages] = useState([])
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [videoUploadProgress, setVideoUploadProgress] = useState(0)
const [removeExistingVideo, setRemoveExistingVideo] = useState(false)
const [showAddForm, setShowAddForm] = useState(false)

const [newProperty, setNewProperty] = useState(() => {
  return readLocalArray('diyarProperties')
})
const [editingProperty, setEditingProperty] = useState(null)
const [formPropertyType, setFormPropertyType] = useState('عقار')
const [selectedCoordinates, setSelectedCoordinates] = useState(null)
const [formLocation, setFormLocation] = useState('')
const [formDistrict, setFormDistrict] = useState('')
const [formAddress, setFormAddress] = useState('')
const [formCenter, setFormCenter] = useState('')
const [formVillage, setFormVillage] = useState('')
const selectedGovernorate = governoratesData.find(
  (gov) =>
    String(gov.name_ar || '').trim() === String(formLocation || '').trim() ||
    (gov.name_ar === 'الاسكندرية' && formLocation === 'الإسكندرية')
)

const availableCenters = centersData.filter(
  (center) =>
    String(center.governorate_id) === String(selectedGovernorate?.id)
)

const selectedCenter = centersData.find(
  (center) => String(center.id) === String(formCenter)
)

const availableVillages = citiesData.filter(
  (city) =>
    String(city.center_gov_id) === String(selectedCenter?.id) &&
    String(city.governorate_id) === String(selectedGovernorate?.id)
)
const handleFormLocationChange = (value) => {
  setFormLocation(value)
  setFormCenter('')
  setFormVillage('')
  setFormDistrict('')
  setFormAddress('')
}

const fillAddressFromCoordinates = async (latitude, longitude) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=ar&addressdetails=1`
    )

    if (!response.ok) throw new Error('تعذر الحصول على العنوان')

    const result = await response.json()
    const address = result.address || {}

  const normalize = (value) =>
  String(value || '')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/\u00A0/g, ' ')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

    const governorateAliases = {
      'giza': 'الجيزة',
      'cairo': 'القاهرة',
      'alexandria': 'الإسكندرية',
      'qalyubia': 'القليوبية',
      'dakahlia': 'الدقهلية',
      'sharqia': 'الشرقية',
      'gharbia': 'الغربية',
      'monufia': 'المنوفية',
      'beheira': 'البحيرة',
      'faiyum': 'الفيوم',
      'beni suef': 'بني سويف',
      'minya': 'المنيا',
      'asyut': 'أسيوط',
      'sohag': 'سوهاج',
      'qena': 'قنا',
      'luxor': 'الأقصر',
      'aswan': 'أسوان',
      'matrouh': 'مطروح',
      'red sea': 'البحر الأحمر',
      'new valley': 'الوادي الجديد',
      'north sinai': 'شمال سيناء',
      'south sinai': 'جنوب سيناء',
      'damietta': 'دمياط',
      'port said': 'بورسعيد',
      'ismailia': 'الإسماعيلية',
      'suez': 'السويس',
      'kafr el sheikh': 'كفر الشيخ'
    }

    const rawGovernorate =
      address.state || address.state_district || ''

    const cleanedGovernorate = rawGovernorate
      .replace('محافظة ', '')
      .trim()

    const governorateName =
  governorateAliases[cleanedGovernorate] ||
  governorates.find(g =>
    normalize(g) === normalize(cleanedGovernorate)
  ) ||
  cleanedGovernorate

const matchedGov = governoratesData.find(g =>
  normalize(g.name_ar) === normalize(governorateName)
)

    if (matchedGov) {
      setFormLocation(matchedGov.name_ar === 'الاسكندرية'
        ? 'الإسكندرية'
        : matchedGov.name_ar)

      const locationParts = [
        address.county,
        address.municipality,
        address.city,
        address.town,
        address.village,
        address.suburb,
        address.neighbourhood
      ].filter(Boolean)

      const matchedCenter = centersData.find(center => {
        if (String(center.governorate_id) !== String(matchedGov.id)) {
          return false
        }

        const centerName = normalize(center.name_ar)
          .replace(/^(مركز|قسم|مدينة)\s*/, '')

       return locationParts.some(part => {
  const partName = normalize(part)
    .replace(/^(مركز|قسم|مدينة)\s*/, '')

  return partName.length > 2 && partName === centerName
})
      })

      if (matchedCenter) {
        setFormCenter(String(matchedCenter.id))

        const villageNames = [
          address.village,
          address.hamlet,
          address.suburb,
          address.neighbourhood,
          address.town,
          address.city
        ].filter(Boolean)

        const matchedVillage = citiesData.find(city => {
          if (
            String(city.center_gov_id) !== String(matchedCenter.id) ||
            String(city.governorate_id) !== String(matchedGov.id)
          ) {
            return false
          }

          const villageName = normalize(city.name_ar)
  .replace(/^(قرية|عزبة|نجع|كفر)\s*/, '')

return villageNames.some(name => {
  const addressName = normalize(name)
    .replace(/^(قرية|عزبة|نجع|كفر)\s*/, '')

  return addressName.length > 2 && villageName === addressName
})
        })

        setFormVillage(matchedVillage ? matchedVillage.name_ar : '')
      } else {
        setFormCenter('')
        setFormVillage('')
      }
    }

    const city =
      address.city ||
      address.town ||
      address.village ||
      address.municipality ||
      address.county ||
      address.suburb ||
      address.neighbourhood ||
      ''

    if (city) setFormDistrict(city)

    const detailedAddress = [
      address.road,
      address.house_number,
      address.building,
      address.neighbourhood,
      address.suburb
    ].filter(Boolean).join('، ')

    if (detailedAddress) setFormAddress(detailedAddress)

  } catch (error) {
    console.error('خطأ استخراج العنوان:', error)
    alert('تم تحديد الموقع، لكن تعذر استخراج العنوان تلقائيًا')
  }
}
useEffect(() => {
  localStorage.setItem('diyarProperties', JSON.stringify(newProperty))
}, [newProperty])
useEffect(() => {
  const params = new URLSearchParams(window.location.search)
  const propertyId = params.get('property')

  if (!propertyId) return

  const found = [...properties, ...newProperty].find(
    p => String(p.id) === String(propertyId)
  )

  if (found) {
    setActiveProperty(found)
    setActiveImageIndex(0)
  }
}, [newProperty])

 useEffect(() => {
  const loadProperties = async () => {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('خطأ تحميل العقارات:', error)
      return
    }

    const cloudProperties = (data || []).map(p => {
      let imgs = []

      try {
        imgs = typeof p.images === 'string'
          ? JSON.parse(p.images || '[]')
          : (p.images || [])
      } catch {
        imgs = []
      }

      return {
        ...p,
        image: imgs[0] || '',
        date: p.created_at
          ? new Date(p.created_at).toLocaleDateString('ar-EG')
          : ''
      }
    })

    setNewProperty(prev => {
      const localOnly = prev.filter(
        p => !(data || []).some(item => String(item.id) === String(p.id))
      )

      return [...cloudProperties, ...localOnly]
    })
  }

  loadProperties()

  const channel = supabase
    .channel('properties-realtime')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'properties'
      },
      payload => {
        if (
          payload.eventType === 'INSERT' ||
          payload.eventType === 'UPDATE'
        ) {
          const record = payload.new
          let imgs = []

          try {
            imgs = typeof record.images === 'string'
              ? JSON.parse(record.images || '[]')
              : (record.images || [])
          } catch {
            imgs = []
          }
          console.log('إحداثيات الإعلان قبل الحفظ:', selectedCoordinates)
          const property = {
            ...record,
            image: imgs[0] || '',
            date: record.created_at
              ? new Date(record.created_at).toLocaleDateString('ar-EG')
              : ''
          }

          setNewProperty(prev => [
            property,
            ...prev.filter(p => String(p.id) !== String(property.id))
          ])
        }

        if (payload.eventType === 'DELETE') {
          setNewProperty(prev =>
            prev.filter(p => String(p.id) !== String(payload.old.id))
          )
        }
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}, [])
useEffect(() => {
  localStorage.setItem('diyarFavorites', JSON.stringify(favorites))
}, [favorites])

const allProperties = [...properties, ...newProperty]
const loadReviews = async (propertyId) => {
  setLoadingReviews(true)

  const { data, error } = await supabase
    .from('property_reviews')
    .select('rating, user_id')
    .eq('property_id', propertyId)

  if (error) {
    console.log('خطأ تحميل التقييمات:', error.message)
    setLoadingReviews(false)
    return
  }

  const reviews = data || []

  const average = reviews.length
    ? reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length
    : 0

  setAverageRating(Number(average.toFixed(1)))
  setReviewsCount(reviews.length)

  const myReview = reviews.find(
    item => item.user_id === user?.id
  )

  setUserRating(myReview ? myReview.rating : 0)
  setReviewRating(myReview ? myReview.rating : 0)

  setLoadingReviews(false)
}

const saveReview = async () => {
  if (!user) {
    alert('يجب تسجيل الدخول أولاً لتقييم العقار')
    return
  }

  if (!activeProperty || reviewRating < 1 || reviewRating > 5) {
    alert('اختر تقييمًا من نجمة إلى 5 نجوم')
    return
  }

  const { error } = await supabase
    .from('property_reviews')
    .upsert({
      property_id: activeProperty.id,
      user_id: user.id,
      rating: reviewRating
    }, {
      onConflict: 'property_id,user_id'
    })

  if (error) {
    alert('تعذر حفظ التقييم: ' + error.message)
    return
  }

  alert('تم حفظ تقييمك بنجاح ⭐')
  await loadReviews(activeProperty.id)
}
const toggleFavorite = (id) => {
  setFavorites(prev =>
    prev.includes(id)
      ? prev.filter(item => item !== id)
      : [...prev, id]
  )
}
const editProperty = (property) => {
  if (!user || (String(property.user_id) !== String(user.id) && !isAdmin)) {
    alert('يمكنك تعديل إعلاناتك فقط')
    return
  }

  setActiveProperty(null)
  setEditingProperty(property)

let existingImages = []

try {
  existingImages = Array.isArray(property.images)
    ? property.images
    : JSON.parse(property.images || '[]')
} catch {
  existingImages = property.image ? [property.image] : []
}

if (!existingImages.length && property.image) {
  existingImages = [property.image]
}

setPreviewImages(existingImages.filter(Boolean))
  setSelectedVideo(null)
setRemoveExistingVideo(false)
  setFormPropertyType(property.property_type || 'عقار')
  setFormLocation(property.location || '')
const propertyCenter = centersData.find(center =>
  String(center.id) === String(property.center) ||
  String(center.name_ar || '').trim() === String(property.center || '').trim()
)

setFormCenter(propertyCenter ? String(propertyCenter.id) : '')
setFormVillage(property.village || '')
setFormDistrict(property.district || '')
setFormAddress(property.address || '')

setSelectedCoordinates(
  property.latitude != null && property.longitude != null
    ? [Number(property.latitude), Number(property.longitude)]
    : null
)
  setShowAddForm(true)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}


const updatePropertyStatus = async (property, newStatus) => {
  newStatus = String(newStatus || '').trim()

  if (!user || (String(property.user_id) !== String(user.id) && !isAdmin)) {
    alert('غير مسموح لك بتغيير حالة هذا الإعلان')
    return
  }

  const allowedStatuses = property.purpose === 'بيع'
    ? ['متاح', 'تم البيع']
    : ['متاح', 'تم التأجير']

  if (!allowedStatuses.includes(newStatus)) {
    alert('حالة الإعلان لا تتوافق مع نوع العرض')
    return
  }

  let statusQuery = supabase
    .from('properties')
    .update({ status: newStatus })
    .eq('id', property.id)

  if (!isAdmin) {
    statusQuery = statusQuery.eq('user_id', user.id)
  }

  const { data: updatedStatus, error } = await statusQuery
    .select('id, status')
    .maybeSingle()

  if (error || !updatedStatus) {
    alert('فشل حفظ الحالة: ' + (error?.message || 'لا تملك صلاحية تعديل هذا الإعلان'))
    return
  }

  setNewProperty(prev =>
    prev.map(p =>
      p.id === property.id ? { ...p, status: newStatus } : p
    )
  )

  setActiveProperty(prev =>
    prev?.id === property.id
      ? { ...prev, status: newStatus }
      : prev
  )

  alert('تم حفظ الحالة بنجاح')
}
const deleteProperty = async (id) => {
  if (!user) return

  const { error } = await supabase
    .from('properties')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    alert('تعذر حذف العقار: ' + error.message)
    return
  }

  setNewProperty(prev =>
    prev.filter(p => p.id !== id)
  )

  setActiveProperty(null)

  alert('تم حذف العقار بنجاح')
}

const togglePropertyVisibility = async (property) => {
  if (!isAdmin) return

  const nextHidden = !property.is_hidden

  const { error } = await supabase
    .from('properties')
    .update({ is_hidden: nextHidden })
    .eq('id', property.id)

  if (error) {
    alert('تعذر تغيير حالة الإعلان: ' + error.message)
    return
  }

  const { error: logError } = await supabase
    .from('admin_activity')
    .insert({
      admin_id: user.id,
      property_id: property.id,
      property_title: property.title,
      action: nextHidden ? 'إخفاء الإعلان' : 'إظهار الإعلان'
    })

  if (logError) {
    console.error('تعذر تسجيل العملية:', logError.message)
  }

  setNewProperty(prev =>
    prev.map(p =>
      p.id === property.id
        ? { ...p, is_hidden: nextHidden }
        : p
    )
  )
}

const loadAdminActivity = async () => {
  if (!isAdmin) return

  setLoadingAdminActivity(true)

  const { data, error } = await supabase
    .from('admin_activity')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    alert('تعذر تحميل سجل العمليات: ' + error.message)
    setLoadingAdminActivity(false)
    return
  }

const loadOfficeRequests = async () => {
  if (!isAdmin) return

  setLoadingOfficeRequests(true)

  const { data, error } = await supabase
    .from('office_requests')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    alert('تعذر تحميل طلبات المكاتب: ' + error.message)
    setLoadingOfficeRequests(false)
    return
  }

  setOfficeRequests(data || [])
  setLoadingOfficeRequests(false)
}

const reviewOfficeRequest = async (request, nextStatus) => {
  if (!isAdmin) return
  if (!['approved', 'rejected'].includes(nextStatus)) return

  const message = nextStatus === 'approved'
    ? 'هل تريد الموافقة على طلب هذا المكتب؟'
    : 'هل تريد رفض طلب هذا المكتب؟'

  if (!window.confirm(message)) return

  setProcessingOfficeRequest(request.id)

  const { data, error } = await supabase
    .from('office_requests')
    .update({
      status: nextStatus,
      reviewed_at: new Date().toISOString()
    })
    .eq('id', request.id)
    .select()
    .single()

  if (error) {
    alert('تعذر تحديث الطلب: ' + error.message)
  } else {
    setOfficeRequests(prev =>
      prev.map(item => item.id === request.id ? data : item)
    )
    alert(nextStatus === 'approved' ? 'تمت الموافقة على الطلب' : 'تم رفض الطلب')
  }

  setProcessingOfficeRequest(null)
}
const loadPaymentOrders = async () => {
  if (!isAdmin) return

  setLoadingPaymentOrders(true)

  const { data, error } = await supabase
    .from('payment_orders')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) {
    alert('تعذر تحميل عمليات الدفع: ' + error.message)
    setLoadingPaymentOrders(false)
    return
  }

  const ordersWithProofs = await Promise.all(
    (data || []).map(async (order) => {
      if (!order.proof_image_url) return order

      const { data: signedData, error: signedError } =
        await supabase.storage
          .from('payment-proofs')
          .createSignedUrl(order.proof_image_url, 60 * 60)

      if (signedError) {
        console.error('تعذر فتح صورة الإثبات:', signedError)
        return order
      }

      return {
        ...order,
        proof_signed_url: signedData?.signedUrl || null
      }
    })
  )

  setPaymentOrders(ordersWithProofs)
  setLoadingPaymentOrders(false)
  setShowPaymentOrders(true)
}


  setPaymentOrders(data || [])
  setLoadingPaymentOrders(false)
  setShowPaymentOrders(true)
}
const reviewPaymentOrder = async (order, nextStatus) => {
  if (!isAdmin) return
  if (!['paid', 'failed'].includes(nextStatus)) return

  const message = nextStatus === 'paid'
    ? 'هل تأكدت من وصول المبلغ وتريد قبول الدفع؟'
    : 'هل تريد رفض عملية الدفع؟'

  if (!window.confirm(message)) return

  const adminNote = window.prompt('اكتب ملاحظة (اختياري):')
  if (adminNote === null) return

  setProcessingPaymentOrder(order.id)

  const { data, error } = await supabase
    .from('payment_orders')
    .update({
      status: nextStatus,
      admin_note: adminNote,
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
      paid_at: nextStatus === 'paid'
        ? new Date().toISOString()
        : null
    })
    .eq('id', order.id)
    .select()
    .single()

  if (error) {
    alert('تعذر تحديث عملية الدفع: ' + error.message)
  } else {
    setPaymentOrders(prev =>
      prev.map(item => item.id === order.id ? data : item)
    )
    alert(nextStatus === 'paid' ? 'تم قبول الدفع' : 'تم رفض الدفع')
  }

  setProcessingPaymentOrder(null)
}
const adminDeleteProperty = async (property) => {
  if (!isAdmin) return

  const confirmed = window.confirm(
    'هل أنت متأكد من حذف هذا الإعلان نهائيًا؟'
  )

  if (!confirmed) return

  const { error } = await supabase
    .from('properties')
    .delete()
    .eq('id', property.id)

  if (error) {
    alert('تعذر حذف الإعلان: ' + error.message)
    return
  }

  // تسجيل عملية الحذف في سجل الإدارة
  const { error: logError } = await supabase
    .from('admin_activity')
    .insert({
      admin_id: user.id,
      property_id: property.id,
      property_title: property.title,
      action: 'حذف الإعلان'
    })

  if (logError) {
    console.error('تعذر تسجيل العملية:', logError.message)
  }

  setNewProperty(prev =>
    prev.filter(p => p.id !== property.id)
  )

  if (activeProperty?.id === property.id) {
    setActiveProperty(null)
  }

  alert('تم حذف الإعلان بنجاح')
}

const filtered = allProperties.filter(p =>
  (!p.is_hidden || isAdmin || (user?.id && String(p.user_id) === String(user.id))) &&
  (propertySection === 'أرض'
  ? (p.property_type || 'عقار').startsWith('أرض')
  : !(p.property_type || 'عقار').startsWith('أرض')) &&
  (!showFavorites || favorites.includes(p.id)) &&
  (!showMyProperties || (user?.id && String(p.user_id) === String(user.id))) &&
  (minPrice === '' || toNumericValue(p.price) >= toNumericValue(minPrice)) &&
  (maxPrice === '' || toNumericValue(p.price) <= toNumericValue(maxPrice)) &&
  (minArea === '' || toNumericValue(p.area) >= toNumericValue(minArea)) &&
  (maxArea === '' || toNumericValue(p.area) <= toNumericValue(maxArea)) &&
  (statusFilter === 'الكل' || (p.status || 'متاح') === statusFilter) &&
  (selected === 'كل المحافظات' || p.location === selected) &&
  (purpose === 'الكل' || p.purpose === purpose) &&
  (
    (p.title || '').includes(search) ||
    (p.location || '').includes(search) ||
    (p.district || '').includes(search)
  )
)

const sortedProperties = [...filtered].sort((a, b) => {
  const aFeatured = a.is_featured &&
    (!a.featured_until || new Date(a.featured_until) > new Date())

  const bFeatured = b.is_featured &&
    (!b.featured_until || new Date(b.featured_until) > new Date())

  if (aFeatured !== bFeatured) {
    return Number(bFeatured) - Number(aFeatured)
  }

  if (sortOrder === 'low') return toNumericValue(a.price) - toNumericValue(b.price)
  if (sortOrder === 'high') return toNumericValue(b.price) - toNumericValue(a.price)
  if (sortOrder === 'newest') return toNumericValue(b.id) - toNumericValue(a.id)

  return 0
})
const mapProperties = sortedProperties.filter(p =>
  p.latitude !== null &&
  p.latitude !== undefined &&
  p.longitude !== null &&
  p.longitude !== undefined &&
  Number.isFinite(Number(p.latitude)) &&
  Number.isFinite(Number(p.longitude))
)
const totalProperties = allProperties.length

const saleProperties = allProperties.filter(
  p => p.purpose === 'بيع'
).length

const rentProperties = allProperties.filter(
  p => p.purpose === 'إيجار'
).length

const availableProperties = allProperties.filter(
  p => (p.status || 'متاح') === 'متاح'
).length

const totalViews = allProperties.reduce(
  (sum, p) => sum + (Number(p.views) || 0),
  0
)
useEffect(() => {
  if (activeProperty) {
    loadReviews(activeProperty.id)
  } else {
    setAverageRating(0)
    setReviewsCount(0)
    setUserRating(0)
    setReviewRating(0)
  }
}, [activeProperty])
  return (
    <div className="app" dir="rtl">
    {user && (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginLeft: 'auto',
    direction: 'rtl'
  }}>
   
<>


  <input
    id="avatar-upload"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    style={{ display: 'none' }}
    disabled={uploadingAvatar}
    onChange={async (e) => {
      const file = e.target.files[0]
      if (!file || !user) return

      if (file.size > 2 * 1024 * 1024) {
        alert('حجم الصورة يجب ألا يتجاوز 2 ميجابايت')
        e.target.value = ''
        return
      }

      setUploadingAvatar(true)

      try {
        const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        const filePath = `${user.id}/${Date.now()}-${fileName}`

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, file)

        if (uploadError) throw uploadError

        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath)

        const { data, error } = await supabase.auth.updateUser({
          data: { avatar_url: urlData.publicUrl }
        })

        if (error) throw error

        setUser(data.user)
        alert('تم تغيير الصورة الشخصية بنجاح')
      } catch (error) {
        alert('تعذر رفع الصورة: ' + error.message)
      } finally {
        setUploadingAvatar(false)
        e.target.value = ''
      }
    }}
  />

  {showAvatar && (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.85)',
        zIndex: 9999,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'column',
        gap: '20px'
      }}
    >
      <button
        onClick={() => setShowAvatar(false)}
        style={{
          position: 'absolute',
          top: '20px',
          right: '25px',
          fontSize: '30px',
          background: 'none',
          color: 'white',
          border: 'none',
          cursor: 'pointer'
        }}
      >
        ×
      </button>

      <img
        src={user.user_metadata?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=D4AF37&color=000'}
        alt="الصورة الشخصية"
        style={{
          maxWidth: '85%',
          maxHeight: '65vh',
          objectFit: 'contain',
          borderRadius: '12px'
        }}
      />

      <label
        htmlFor="avatar-upload"
        style={{
          background: '#D4AF37',
          color: '#000',
          padding: '12px 25px',
          borderRadius: '8px',
          cursor: 'pointer',
          fontWeight: 'bold'
        }}
      >
        تغيير الصورة
       </label>
    </div>
  )}
</>
</div>
)}

{showAccountSettings && (
  <div
    onClick={() => setShowAccountSettings(false)}
    style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.65)',
      zIndex: 10000
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        position: 'absolute',
        top: 0,
        right: 0,
        width: '320px',
        maxWidth: '85%',
        height: '100%',
        background: '#171717',
        color: 'white',
        padding: '25px',
        boxSizing: 'border-box',
        overflowY: 'auto',
        borderLeft: '2px solid #D4AF37'
      }}
    >
      <button
        onClick={() => setShowAccountSettings(false)}
        style={{
          float: 'left',
          background: 'none',
          color: 'white',
          border: 'none',
          fontSize: '28px',
          cursor: 'pointer'
        }}
      >
        ×
      </button>

      <h2 style={{ color: '#D4AF37' }}>إعدادات حساب ديار</h2>

      <p style={{ color: '#ccc' }}>
        {user.email}
      </p>

      <hr style={{ borderColor: '#555' }} />

      <h3>تعديل الاسم الشخصي</h3>

      <input
        type="text"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
        placeholder="اكتب اسمك الجديد"
        style={{
          width: '100%',
          padding: '12px',
          boxSizing: 'border-box',
          borderRadius: '8px',
          border: '1px solid #D4AF37',
          marginBottom: '10px'
        }}
      />

      <button
        onClick={async () => {
          if (!newName.trim()) {
            alert('اكتب الاسم أولاً')
            return
          }

          const { data, error } = await supabase.auth.updateUser({
            data: { full_name: newName.trim() }
          })

          if (error) {
            alert('تعذر تعديل الاسم: ' + error.message)
            return
          }

          setUser(data.user)
          alert('تم تعديل الاسم بنجاح')
        }}
        style={{
          width: '100%',
          padding: '12px',
          background: '#D4AF37',
          color: '#000',
          border: 'none',
          borderRadius: '8px',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        حفظ الاسم
      </button>

      <hr style={{ borderColor: '#555', margin: '22px 0' }} />
      
<h3>تغيير كلمة المرور</h3>

<input
  type="password"
  placeholder="كلمة المرور الجديدة"
  value={newPassword}
  onChange={(e) => setNewPassword(e.target.value)}
  style={{
    width: '100%',
    padding: '12px',
    boxSizing: 'border-box',
    borderRadius: '8px',
    marginBottom: '10px'
  }}
/>

<input
  type="password"
  placeholder="تأكيد كلمة المرور الجديدة"
  value={confirmPassword}
  onChange={(e) => setConfirmPassword(e.target.value)}
  style={{
    width: '100%',
    padding: '12px',
    boxSizing: 'border-box',
    borderRadius: '8px',
    marginBottom: '10px'
  }}
/>


<h3>تغيير البريد الإلكتروني</h3>

<input
  type="email"
  placeholder="البريد الإلكتروني الجديد"
  value={newEmail}
  onChange={(e) => setNewEmail(e.target.value)}
  style={{
    width: '100%',
    padding: '12px',
    boxSizing: 'border-box',
    borderRadius: '8px',
    marginBottom: '10px'
  }}
/>

<button
  onClick={async () => {
    if (!newEmail.trim() || !newEmail.includes('@')) {
      alert('اكتب بريد إلكتروني صحيح')
      return
    }

    const { error } = await supabase.auth.updateUser({
      email: newEmail.trim()
    })

    if (error) {
      alert('تعذر تغيير البريد: ' + error.message)
      return
    }

    setNewEmail('')
    alert('تم إرسال رسالة تأكيد إلى البريد الجديد. افتح الرسالة وأكد التغيير.')
  }}
  style={{
    width: '100%',
    padding: '12px',
    background: '#D4AF37',
    color: '#000',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer'
  }}
>
  تأكيد تغيير البريد
</button>

<hr style={{ borderColor: '#555', margin: '22px 0' }} />

<h3>الصورة الشخصية</h3>


      <button
        onClick={() => {
          setShowAccountSettings(false)
          setShowAvatar(true)
        }}
        style={{
          width: '100%',
          padding: '12px',
          background: '#292929',
          color: '#D4AF37',
          border: '1px solid #D4AF37',
          borderRadius: '8px',
          cursor: 'pointer'
        }}
      >
        عرض أو تغيير الصورة
      </button>

      <hr style={{ borderColor: '#555', margin: '22px 0' }} />

<button
  onClick={async () => {
    if (newPassword.length < 6) {
      alert('كلمة المرور يجب ألا تقل عن 6 أحرف')
      return
    }

    if (newPassword !== confirmPassword) {
      alert('كلمتا المرور غير متطابقتين')
      return
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword
    })

    if (error) {
      alert('تعذر تغيير كلمة المرور: ' + error.message)
      return
    }

    setNewPassword('')
    setConfirmPassword('')
    alert('تم تغيير كلمة المرور بنجاح')
  }}
  style={{
    width: '100%',
    padding: '12px',
    background: '#D4AF37',
    color: '#000',
    border: 'none',
    borderRadius: '8px',
    fontWeight: 'bold',
    cursor: 'pointer'
  }}
>
  حفظ كلمة المرور
</button>

<div style={{ background: '#211f1b', border: '1px solid #D4AF37', borderRadius: '12px', padding: '15px', marginBottom: '18px' }}>
  <h3 style={{ color: '#D4AF37' }}>طلب تحويل الحساب إلى مكتب عقاري</h3>

  {officeRequest?.status === 'pending' ? (
    <p style={{ color: '#f0c75e' }}>طلبك قيد المراجعة</p>
  ) : officeRequest?.status === 'approved' ? (
    <p style={{ color: '#65d69a' }}>تمت الموافقة على حساب المكتب</p>
  ) : (
    <>
      {officeRequest?.status === 'rejected' && (
        <p style={{ color: '#ff8888' }}>تم رفض الطلب السابق. يمكنك إرسال طلب جديد. {officeRequest.admin_note}</p>
      )}

      <input value={officeName} onChange={e => setOfficeName(e.target.value)} placeholder="اسم المكتب" style={{ width: '100%', padding: '12px', marginBottom: '10px', boxSizing: 'border-box' }} />

      <input value={officePhone} onChange={e => setOfficePhone(e.target.value)} placeholder="رقم الهاتف" type="tel" style={{ width: '100%', padding: '12px', marginBottom: '10px', boxSizing: 'border-box' }} />

      <input value={officeAddress} onChange={e => setOfficeAddress(e.target.value)} placeholder="عنوان المكتب" style={{ width: '100%', padding: '12px', marginBottom: '10px', boxSizing: 'border-box' }} />

      <button
        disabled={submittingOffice}
        onClick={async () => {
          if (!officeName.trim() || !officePhone.trim() || !officeAddress.trim()) {
            alert('أكمل جميع بيانات المكتب')
            return
          }

          setSubmittingOffice(true)

          try {
            const { data, error } = await supabase
              .from('office_requests')
              .insert({
                user_id: user.id,
                office_name: officeName.trim(),
                phone: officePhone.trim(),
                address: officeAddress.trim()
              })
              .select()
              .single()

            if (error) {
              alert('تعذر إرسال الطلب: ' + error.message)
              return
            }

            setOfficeRequest(data)
            alert('تم إرسال طلب المكتب بنجاح')
          } finally {
            setSubmittingOffice(false)
          }
        }}
        style={{ width: '100%', padding: '12px', background: '#D4AF37', color: '#000', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}
      >
        {submittingOffice ? 'جارٍ الإرسال...' : 'إرسال طلب المكتب'}
      </button>
    </>
  )}
</div>
<button
  onClick={() => {
    setShowAccountSettings(false)
    setShowFavorites(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }}
  style={{
    width: '100%',
    padding: '12px',
    background: '#292929',
    color: '#D4AF37',
    border: '1px solid #D4AF37',
    borderRadius: '8px',
    cursor: 'pointer',
    marginBottom: '12px'
  }}
>
  🏠 إعلاناتي العقارية
</button>

<button
  onClick={() => {
    setNewName(user.user_metadata?.full_name || '')
    setShowAccountSettings(true)
  }}
  style={{
    background: '#D4AF37',
    color: '#000',
    border: 'none',
    borderRadius: '8px',
    padding: '8px 12px',
    cursor: 'pointer',
    fontWeight: 'bold'
  }}
>
  ⚙️ إعدادات الحساب
</button>
</div>
</div>
)}  <header className="navbar">
        <a className="brand" href="#home">
          <img className="brand-icon" src="/diyar-capital-logo.png" alt="ديار العاصمة" />
          <span><strong>ديار العاصمة</strong><small>DIYAR CAPITAL</small></span>
        </a>
        <nav>
          <a
  href="#home"
  onClick={() => {
    setShowMyProperties(false)
    setShowFavorites(false)
    setSearch('')
    setSelected('كل المحافظات')
    setPurpose('الكل')
    setStatusFilter('الكل')
    setMinPrice('')
    setMaxPrice('')
    setMinArea('')
    setMaxArea('')
    setSortOrder('newest')
  }}
>
  الرئيسية
</a>
          <a href="#map">المحافظات</a>
         <a
  href="#properties"
  onClick={() => {
    setPropertySection('عقار')
    setShowMyProperties(false)
    setShowFavorites(false)
  }}
>
  العقارات
</a>

<a
  href="#properties"
  onClick={() => {
    setPropertySection('أرض')
    setShowMyProperties(false)
    setShowFavorites(false)
    setPurpose('الكل')
    setStatusFilter('الكل')
  }}
>
  🌳 الأراضي
</a>
          {user && (
  <a
    href="#properties"
    onClick={() => {
      setShowMyProperties(true)
      setShowFavorites(false)
      setPurpose('الكل')
      setStatusFilter('الكل')
    }}
  >
    إعلاناتي
  </a>
)}
        </nav>
        {isAdmin && (
  <button
    className="add-button"
    onClick={() => setShowAdminPanel(true)}
  >
    👑 لوحة الإدارة
  </button>
)}
        <div className="nav-actions">
          {user && (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  }}>
 <img
  src={user.user_metadata?.avatar_url || 'https://ui-avatars.com/api/?name=User&background=D4AF37&color=000'}
  alt="الصورة الشخصية"
  onClick={() => setShowAvatar(true)}
  style={{
    width: '38px',
    height: '38px',
    borderRadius: '50%',
    objectFit: 'cover',
    cursor: 'pointer'
  }}
/>

    <span style={{ fontWeight: 'bold' }}>
      {user.user_metadata?.full_name || user.email}
    </span>

    <button
      className="add-button"
      onClick={() => setShowAccountSettings(true)}
    >
      ⚙️ إعدادات الحساب
    </button>
  </div>
)}
  <button
    className="add-button"
    onClick={() => {
  if (user) {
    supabase.auth.signOut()
    return
  }
  setAuthMode('login')
  setShowAuthForm(true)
}}
>
  {user ? 'تسجيل الخروج' : 'تسجيل الدخول'}
</button>

  <button
    className="add-button"
   onClick={() => {
  if (!user) {
    setAuthMode('login')
    setShowAuthForm(true)
    return
  }
 setEditingProperty(null)
 setFormPropertyType(propertySection === 'أرض' ? 'أرض سكنية' : 'عقار')
setFormLocation('')
setFormCenter('')
setFormVillage('')
setFormDistrict('')
setFormAddress('')
setSelectedCoordinates(null)
setShowAddForm(true)
}}
>
  {propertySection === 'أرض' ? '+ أضف أرضك' : '+ أضف عقارك'}
</button>
</div>
</header>
<div className="diyar-stats">
  <h2>إحصائيات ديار</h2>

  <div className="diyar-stats-grid">
    {[
      { title: 'إجمالي الإعلانات', value: totalProperties, icon: '🏘️' },
      { title: 'إعلانات للبيع', value: saleProperties, icon: '🏠' },
      { title: 'إعلانات للإيجار', value: rentProperties, icon: '🔑' },
      { title: 'الإعلانات المتاحة', value: availableProperties, icon: '✅' },
      { title: 'إجمالي المشاهدات', value: totalViews, icon: '👁️' }
    ].map((item, index) => (
      <div className="diyar-stat-card" key={index}>
        <div className="diyar-stat-icon">{item.icon}</div>
        <div className="diyar-stat-value">
          {item.value.toLocaleString('ar-EG')}
        </div>
        <div className="diyar-stat-title">{item.title}</div>
      </div>
    ))}
  </div>
</div>
{showAdminPanel && isAdmin && (
  <section style={{
    background: '#211f1b',
    color: '#fff',
    padding: '25px',
    margin: '25px auto',
    maxWidth: '1000px',
    border: '1px solid #c9a24b',
    borderRadius: '15px'
  }}>
    <h2 style={{ color: '#d5ad55', marginBottom: '20px' }}>
      👑 لوحة إدارة ديار
    </h2>
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
  gap: '12px',
  margin: '20px 0'
}}>
  <div style={{
    background: '#302b20',
    padding: '18px',
    borderRadius: '12px',
    textAlign: 'center'
  }}>
    <h3 style={{ color: '#d5ad55' }}>🏘️ إجمالي الإعلانات</h3>
    <strong style={{ fontSize: '28px' }}>
      {newProperty.filter(p => p.user_id).length}
    </strong>
  </div>

  <div style={{
    background: '#183326',
    padding: '18px',
    borderRadius: '12px',
    textAlign: 'center'
  }}>
    <h3 style={{ color: '#4ade80' }}>✅ الإعلانات الظاهرة</h3>
    <strong style={{ fontSize: '28px' }}>
      {newProperty.filter(p => p.user_id && !p.is_hidden).length}
    </strong>
  </div>

  <div style={{
    background: '#382323',
    padding: '18px',
    borderRadius: '12px',
    textAlign: 'center'
  }}>
    <h3 style={{ color: '#f87171' }}>🚫 الإعلانات المخفية</h3>
    <strong style={{ fontSize: '28px' }}>
      {newProperty.filter(p => p.user_id && p.is_hidden).length}
    </strong>
  </div>

  <div style={{
    background: '#3a3020',
    padding: '18px',
    borderRadius: '12px',
    textAlign: 'center'
  }}>
    <h3 style={{ color: '#d5ad55' }}>⭐ الإعلانات المميزة</h3>
    <strong style={{ fontSize: '28px' }}>
      {newProperty.filter(p =>
        p.user_id &&
        p.is_featured &&
        (!p.featured_until || new Date(p.featured_until) > new Date())
      ).length}
    </strong>
  </div>
</div>
    <button
      onClick={() => setShowAdminPanel(false)}
      className="add-button"
    >
      إغلاق اللوحة
    </button>

<button
  onClick={loadAdminActivity}
  className="add-button"
  style={{ marginRight: '10px' }}
>
  📋 سجل العمليات
</button>

<button
  type="button"
  className="add-button"
  style={{ marginRight: '10px', background: '#302b20', color: '#d5ad55' }}
  onClick={() => {
    setShowOfficeRequests(!showOfficeRequests)
    if (!showOfficeRequests) loadOfficeRequests()
  }}
>
  🏢 طلبات المكاتب
</button>
<button
  type="button"
  className="add-button"
  style={{ marginRight: '10px', background: '#302b20', color: '#d5ad55' }}
  onClick={() => {
    setShowPaymentOrders(!showPaymentOrders)
    if (!showPaymentOrders) loadPaymentOrders()
  }}
>
  💳 عمليات الدفع
</button>
{showOfficeRequests && (
  <div style={{
    background: '#211f1b',
    border: '1px solid #c9a24b',
    borderRadius: '12px',
    padding: '16px',
    margin: '15px 0'
  }}>
    <h3 style={{ color: '#d5ad55' }}>🏢 طلبات تحويل الحساب إلى مكتب عقاري</h3>

    {loadingOfficeRequests ? (
      <p>جارٍ تحميل الطلبات...</p>
    ) : officeRequests.length === 0 ? (
      <p>لا توجد طلبات مكاتب حتى الآن.</p>
    ) : (
      officeRequests.map(request => (
        <div key={request.id} style={{
          background: '#302b20',
          padding: '14px',
          borderRadius: '10px',
          marginTop: '12px'
        }}>
          <h4 style={{ color: '#d5ad55' }}>{request.office_name}</h4>
          <p>📞 الهاتف: {request.phone}</p>
          <p>📍 العنوان: {request.address}</p>
          <p>📅 تاريخ الطلب: {new Date(request.created_at).toLocaleString('ar-EG')}</p>
          <p>
            الحالة: {
              request.status === 'pending' ? '⏳ قيد المراجعة' :
              request.status === 'approved' ? '✅ تمت الموافقة' :
              '❌ مرفوض'
            }
          </p>

          {request.admin_note && <p>ملاحظة الإدارة: {request.admin_note}</p>}

          {request.status === 'pending' && (
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="add-button"
                disabled={processingOfficeRequest === request.id}
                onClick={() => reviewOfficeRequest(request, 'approved')}
              >
                ✅ موافقة
              </button>
              <button
                type="button"
                className="add-button"
                disabled={processingOfficeRequest === request.id}
                style={{ background: '#8b1e1e', color: '#fff' }}
                onClick={() => reviewOfficeRequest(request, 'rejected')}
              >
                ❌ رفض
              </button>
            </div>
          )}
        </div>
      ))
    )}
  </div>
)}

{showPaymentOrders && (
  <div style={{
    background: '#211f1b',
    border: '1px solid #c9a24b',
    borderRadius: '12px',
    padding: '16px',
    margin: '15px 0'
  }}>
    <h3 style={{ color: '#d5ad55' }}>💳 عمليات الدفع</h3>

    {loadingPaymentOrders ? (
      <p>جارٍ تحميل عمليات الدفع...</p>
    ) : paymentOrders.length === 0 ? (
      <p>لا توجد عمليات دفع حتى الآن.</p>
    ) : (
      paymentOrders.map(order => (
        <div key={order.id} style={{
          background: '#302b20',
          padding: '14px',
          borderRadius: '10px',
          marginTop: '12px'
        }}>
          <p>رقم العملية: {order.id}</p>
          <p>الخدمة: {order.service_type || 'غير محددة'}</p>
          <p>المبلغ: {Number(order.amount_piasters || 0) / 100} جنيه</p>
          <p>رقم مرجع التحويل: {order.transfer_reference || 'غير موجود'}</p>
          <p>تاريخ الطلب: {new Date(order.created_at).toLocaleString('ar-EG')}</p>
          <p>
            الحالة: {
              order.status === 'pending' ? '⏳ قيد المراجعة' :
              order.status === 'paid' ? '✅ مدفوع' :
              '❌ مرفوض'
            }
          </p>
          {order.admin_note && <p>ملاحظة الإدارة: {order.admin_note}</p>}
        </div>
      ))
    )}
  </div>
)}
<input
  type="text"
  placeholder="🔍 ابحث باسم العقار أو المحافظة أو المنطقة..."
  value={adminSearch}
  onChange={(e) => setAdminSearch(e.target.value)}
  style={{
    width: '100%',
    padding: '14px',
    margin: '20px 0',
    borderRadius: '10px',
    border: '1px solid #c9a24b',
    background: '#171614',
    color: '#fff',
    fontSize: '15px'
  }}
/>

{newProperty.filter(p =>
  p.user_id &&
  (
    (p.title || '').includes(adminSearch) ||
    (p.location || '').includes(adminSearch) ||
    (p.district || '').includes(adminSearch)
  )
).map(p => (
      <div key={p.id} style={{
        padding: '15px',
        marginTop: '15px',
        border: '1px solid #555',
        borderRadius: '10px'
      }}>
        <strong>{p.title}</strong>

        <p style={{ margin: '8px 0' }}>
          {p.location} - {p.district}
        </p>

        <p>
          حالة الإعلان: {p.is_hidden ? 'مخفي' : 'ظاهر'}
        </p>

        <div style={{
  display: 'flex',
  gap: '10px',
  flexWrap: 'wrap',
  marginTop: '12px'
}}>
  <button
   onClick={() => {
  setActiveProperty(p)
}}
    className="add-button"
  >
    👁️ عرض التفاصيل
  </button>

<button
  onClick={() => {
    setActiveProperty(null)
    editProperty(p)
  }}
  className="add-button"
>
  ✏️ تعديل الإعلان
</button>

<button
  type="button"
  onClick={() => adminDeleteProperty(p)}
  className="add-button"
  style={{ background: '#8b1e1e', color: '#fff' }}
>
  🗑️ حذف الإعلان
</button>

  <button
    onClick={() => togglePropertyVisibility(p)}
    className="add-button"
  >
    {p.is_hidden ? 'إظهار الإعلان' : 'إخفاء الإعلان'}
  </button>
</div>
      </div>
    ))}
    </section>
)}


{showAdminActivity && (
  <section style={{
    background: '#211f1b',
    color: '#fff',
    padding: '25px',
    margin: '20px auto',
    maxWidth: '1100px',
    border: '1px solid #c9a24b',
    borderRadius: '15px'
  }}>
    <h2 style={{ color: '#d5ad55', marginBottom: '20px' }}>
      📋 سجل عمليات الإدارة
    </h2>

    <button
      className="add-button"
      onClick={() => setShowAdminActivity(false)}
    >
      إغلاق السجل
    </button>

    {loadingAdminActivity ? (
      <p>جاري تحميل السجل...</p>
    ) : adminActivity.length === 0 ? (
      <p>لا توجد عمليات مسجلة حتى الآن.</p>
    ) : (
      adminActivity.map(item => (
        <div key={item.id} style={{
          background: '#10100f',
          padding: '15px',
          marginTop: '12px',
          borderRadius: '10px',
          borderRight: '3px solid #c9a24b'
        }}>
          <h3 style={{ color: '#d5ad55' }}>
            {item.action}
          </h3>
          <p>العقار: {item.property_title || 'غير متاح'}</p>
          <p>رقم الإعلان: {item.property_id || 'غير متاح'}</p>
          <p>
            التاريخ: {new Date(item.created_at).toLocaleString('ar-EG')}
          </p>
        </div>
      ))
    )}
  </section>
)}


      <section className="hero" id="home">
        {showAddForm && (
 <div className="add-form" style={{
  background: '#211f1b',
  color: '#fff',
  padding: '25px',
  position: 'fixed',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  width: 'calc(100% - 30px)',
  maxWidth: '600px',
  maxHeight: '85vh',
  overflowY: 'auto',
  zIndex: 100000,
  border: '1px solid #c9a24b',
  borderRadius: '15px',
  boxShadow: '0 10px 40px rgba(0,0,0,0.8)'
}}>
    <h2>{editingProperty ? 'تعديل الإعلان' : formPropertyType.startsWith('أرض') ? 'أضف أرضك إلى ديار' : 'أضف عقارك إلى ديار'}</h2>

   <form onSubmit={async e => {
  e.preventDefault()
  console.count('DIYAR PUBLISH')

  if (isSubmittingRef.current) return

  isSubmittingRef.current = true
 setIsSubmitting(true)
try {
if (!user) {
  isSubmittingRef.current = false
  setIsSubmitting(false)
  setShowAddForm(false)
  setAuthMode('login')
  setShowAuthForm(true)
  alert('يجب تسجيل الدخول أولاً لإضافة عقار')
  return
}

const data = new FormData(e.currentTarget)
const selectedPurpose = String(data.get('purpose') || 'بيع')
const selectedStatus = String(data.get('status') || 'متاح')

if (
  (selectedPurpose === 'بيع' && selectedStatus === 'تم التأجير') ||
  (selectedPurpose === 'إيجار' && selectedStatus === 'تم البيع')
) {
  alert('حالة الإعلان لا تتوافق مع البيع أو الإيجار')
  return
}

const files = data.getAll('images').filter(file => file.size > 0)

const currentImages = previewImages.length
  ? previewImages
  : (files.length
      ? await readImages(files)
      : (editingProperty?.images || (editingProperty?.image ? [editingProperty.image] : [])))

const images = await Promise.all(
  currentImages.map(async (img) => {
    if (typeof img !== 'string' || !img.startsWith('data:image/')) {
      return img
    }

    const blob = await dataUrlToBlob(img)
    const uploaded = await uploadPropertyImages([blob], user.id)
    return uploaded[0]
  })
)
      let videoUrl = removeExistingVideo
  ? null
  : (editingProperty?.video_url || null)

if (selectedVideo) {
  const safeFileName = selectedVideo.name.replace(/[^a-zA-Z0-9._-]/g, '-')
  const videoPath = `${user.id}/${Date.now()}-${safeFileName}`

  const { data: { session }, error: sessionError } =
    await supabase.auth.getSession()

  if (sessionError || !session) {
    alert('انتهت جلسة تسجيل الدخول، سجل دخولك مرة أخرى')
    return
  }

  setVideoUploadProgress(0)

  await new Promise((resolve, reject) => {
    const upload = new tus.Upload(selectedVideo, {
      endpoint: `${supabaseUrl}/storage/v1/upload/resumable`,
      headers: {
        authorization: `Bearer ${session.access_token}`,
        apikey: supabaseKey
      },
      metadata: {
        bucketName: 'property-videos',
        objectName: videoPath,
        contentType: selectedVideo.type,
        cacheControl: '3600'
      },
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 3000, 5000, 10000],

      onError(error) {
        reject(error)
      },

      onProgress(bytesUploaded, bytesTotal) {
        setVideoUploadProgress(
          Math.round((bytesUploaded / bytesTotal) * 100)
        )
      },

      onSuccess() {
        resolve()
      }
    })

    upload.start()
  })

  const { data: publicVideo } = supabase.storage
    .from('property-videos')
    .getPublicUrl(videoPath)

  videoUrl = publicVideo.publicUrl
}
   const property = {
  id: editingProperty ? editingProperty.id : Date.now(),
  user_id: user.id,
  date: editingProperty?.date || new Date().toLocaleDateString('ar-EG'),
  title: [formVillage, selectedCenter?.name_ar, formLocation].filter(Boolean).join(' - ') || 'عقار جديد',
  property_type: data.get('property_type') || editingProperty?.property_type || 'عقار',
 location: data.get('location'),
   center: selectedCenter?.name_ar || formCenter || '',
  village: formVillage,
district: formDistrict || data.get('district') || editingProperty?.district || '',
address: data.get('address'),
 latitude: selectedCoordinates?.[0] ?? editingProperty?.latitude ?? null,
longitude: selectedCoordinates?.[1] ?? editingProperty?.longitude ?? null,
 area: Number(data.get('area')),

land_area_unit: data.get('land_area_unit') || 'متر مربع',
land_frontage: data.get('land_frontage')
  ? Number(data.get('land_frontage'))
  : null,
land_level: data.get('land_level') || null,
land_facilities: data.getAll('land_facilities'),
land_ownership: data.get('land_ownership') || null,
  rooms: data.get('rooms') ? Number(data.get('rooms')) : null,
  price: data.get('price'),
  whatsapp: normalizeEgyptianWhatsApp(data.get('whatsapp')),
  purpose: data.get('purpose'),
  status: data.get('status'),
  images,
  image: images[0] || 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000',
  video_url: videoUrl,
  description: data.get('description'),
  extra: 'عقار جديد',
is_featured: data.get('featuredDays') === 'keep'
  ? editingProperty?.is_featured || false
  : Number(data.get('featuredDays')) > 0,

featured_until: data.get('featuredDays') === 'keep'
  ? editingProperty?.featured_until || null
  : Number(data.get('featuredDays')) > 0
    ? new Date(Date.now() + Number(data.get('featuredDays')) * 24 * 60 * 60 * 1000).toISOString()
    : null,
}



if (editingProperty) {
  let updateQuery = supabase
    .from('properties')
    .update({
      title: property.title,
      property_type: property.property_type,
      location: property.location,
      center: property.center,
      village: property.village,
      district: property.district,
      address: property.address,
      latitude: property.latitude,
      longitude: property.longitude,
      price: property.price,
      area: property.area,
      land_area_unit: property.land_area_unit,
      land_frontage: property.land_frontage,
      land_level: property.land_level,
      land_facilities: property.land_facilities,
      land_ownership: property.land_ownership,
      rooms: property.rooms,
      whatsapp: property.whatsapp,
      purpose: property.purpose,
      status: property.status,
      is_featured: property.is_featured,
      featured_until: property.featured_until,
      description: property.description,
      images: JSON.stringify(images),
      video_url: property.video_url
    })
    .eq('id', editingProperty.id)

    .eq('id', editingProperty.id)

  if (!isAdmin) {
    updateQuery = updateQuery.eq('user_id', user.id)
  }

  const { data: updatedProperty, error } = await updateQuery
    .select()
    .maybeSingle()

  if (error || !updatedProperty) {
    alert('تعذر تعديل الإعلان: ' + (error?.message || 'لم يتم العثور على الإعلان'))
    return
  }

  if (isAdmin) {
    const { error: logError } = await supabase
      .from('admin_activity')
      .insert({
        admin_id: user.id,
        property_id: editingProperty.id,
        property_title: property.title,
        action: 'تعديل الإعلان'
      })

    if (logError) {
      console.error('تعذر تسجيل عملية التعديل:', logError.message)
    }
  }

  setNewProperty(prev => prev.map(p =>
    p.id === editingProperty.id
      ? {
          ...updatedProperty,
          images,
          image: images[0] || '',
          date: editingProperty.date
        }
      : p
  ))

  setEditingProperty(null)
} else {
  const { data: savedProperty, error } = await supabase
    .from('properties')
    .insert({
      user_id: user.id,
      title: property.title,
      property_type: property.property_type,
      location: property.location,
      center: property.center,
      village: property.village,
      district: property.district,
      address: property.address,
      latitude: property.latitude,
      longitude: property.longitude,
      price: property.price,
      area: property.area,
      land_area_unit: property.land_area_unit,
      land_frontage: property.land_frontage,
      land_level: property.land_level,
      land_facilities: property.land_facilities,
      land_ownership: property.land_ownership,
      rooms: property.rooms,
      whatsapp: property.whatsapp,
      purpose: property.purpose,
      status: property.status,
      is_featured: property.is_featured,
      featured_until: property.featured_until,
  description: property.description,
images: JSON.stringify(images),
video_url: property.video_url
    })
    .select()
    .single()

  if (error) {
    alert('تعذر نشر العقار: ' + error.message)
    return
  }

  if (isAdmin) {
    const { error: logError } = await supabase
      .from('admin_activity')
      .insert({
        admin_id: user.id,
        property_id: savedProperty.id,
        property_title: property.title,
        action: 'إضافة إعلان'
      })

    if (logError) {
      console.error('تعذر تسجيل عملية الإضافة:', logError.message)
    }
  }

  setNewProperty(prev => [
  {
    ...savedProperty,
    images,
    image: images[0] || '',
    date: new Date(savedProperty.created_at).toLocaleDateString('ar-EG')
  },
  ...prev
])
}    setShowAddForm(false)
    setPreviewImages([])
    setSelectedVideo(null)
    setRemoveExistingVideo(false)
    document.querySelector('.add-form form')?.reset()
   } catch (error) {
  console.error('تفاصيل خطأ حفظ الإعلان:', error?.stack || error)

  alert(
    'تفاصيل الخطأ:\n' +
    (error?.stack || error?.message || String(error))
  )

    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
    }}>
<select
  name="location"
  value={formLocation}
  onChange={(e) => handleFormLocationChange(e.target.value)}
  required
>
  <option value="">اختر المحافظة</option>
  {governorates.map(gov => (
    <option key={gov} value={gov}>
      {gov}
    </option>
  ))}
</select>

<select
  name="center"
  value={formCenter}
  onChange={(e) => {
    setFormCenter(e.target.value)
    setFormVillage('')
    setFormDistrict('')
    setFormAddress('')
  }}
  required
>
  <option value="">اختر المركز</option>
  {availableCenters.map(center => (
    <option key={center.id} value={String(center.id)}>
      {center.name_ar}
    </option>
  ))}
</select>

<select
  name="village"
  value={formVillage}
 onChange={(e) => {
  setFormVillage(e.target.value)
  setFormDistrict('')
  setFormAddress('')
  setSelectedCoordinates(null)
}}
  required
>
  <option value="">اختر المدينة أو القرية</option>
  {availableVillages.map(city => (
    <option key={city.id} value={city.name_ar}>
      {city.name_ar}
    </option>
  ))}
</select>

<input
  name="address"
  placeholder="العنوان التفصيلي (اختياري)"
  value={formAddress}
  onChange={(e) => setFormAddress(e.target.value)}
/>

<label>نوع الإعلان</label>
<select
  name="property_type"
  value={formPropertyType}
  onChange={(e) => setFormPropertyType(e.target.value)}
  required
>
  <option value="عقار">عقار</option>
  <option value="أرض سكنية">أرض سكنية</option>
  <option value="أرض زراعية">أرض زراعية</option>
  <option value="أرض تجارية">أرض تجارية</option>
  <option value="أرض صناعية">أرض صناعية</option>
</select>
    <input
  name="area"
  type="number"
  placeholder="المساحة"
  defaultValue={editingProperty?.area || ''}
  required
/>

{formPropertyType.startsWith('أرض') && (
  <>
    <select
      name="land_area_unit"
      defaultValue={editingProperty?.land_area_unit || 'متر مربع'}
    >
      <option value="متر مربع">المساحة بالمتر المربع</option>
      <option value="فدان">المساحة بالفدان</option>
    </select>

    <input
      name="land_frontage"
      type="number"
      step="0.01"
      placeholder="عرض واجهة الأرض بالمتر"
      defaultValue={editingProperty?.land_frontage || ''}
    />

    <select
      name="land_level"
      defaultValue={editingProperty?.land_level || ''}
    >
      <option value="">طبيعة الأرض</option>
      <option value="مستوية">مستوية</option>
      <option value="غير مستوية">غير مستوية</option>
    </select>

    <select
      name="land_ownership"
      defaultValue={editingProperty?.land_ownership || ''}
    >
      <option value="">حالة الملكية</option>
      <option value="مسجلة">مسجلة</option>
      <option value="عقد ابتدائي">عقد ابتدائي</option>
      <option value="وضع يد">وضع يد</option>
    </select>
    <label>المرافق المتوفرة في الأرض</label>

<div className="land-facilities">
  {['مياه', 'كهرباء', 'صرف صحي', 'غاز'].map(item => (
    <label key={item}>
      <input
        type="checkbox"
        name="land_facilities"
        value={item}
        defaultChecked={editingProperty?.land_facilities?.includes(item) || false}
      />
      {item}
    </label>
  ))}
</div>
  </>
)}
    {!formPropertyType.startsWith('أرض') && (
  <input
    name="rooms"
    type="number"
    placeholder="عدد الغرف"
    defaultValue={editingProperty?.rooms || ''}
  />
)}

     <input
  name="price"
  placeholder="السعر بالجنيه"
  defaultValue={editingProperty?.price || ''}
  required
/>
<input
  name="whatsapp"
  type="tel"
  placeholder="رقم واتساب صاحب العقار (مثال: 201012345678)"
  defaultValue={editingProperty?.whatsapp || ''}
 pattern="(01[0125][0-9]{8}|201[0125][0-9]{8})"
 title="اكتب رقم موبايل مصري صحيح يبدأ بـ 010 أو 011 أو 012 أو 015"
/>
     <select
  name="purpose"
  defaultValue={editingProperty?.purpose || 'بيع'}
  required
>
        <option value="بيع">بيع</option>
        <option value="إيجار">إيجار</option>
      </select>
      <label>حالة العقار</label>
<select
  name="status"
  defaultValue={editingProperty?.status || 'متاح'}
  required
>
  <option value={'متاح'}>متاح</option>
<option value={'تم البيع'}>تم البيع</option>
<option value={'تم التأجير'}>تم التأجير</option>
</select>

<label>مدة الإعلان المميز</label>
<select
  name="featuredDays"
  defaultValue={editingProperty?.is_featured ? "keep" : "0"}
>
  {editingProperty?.is_featured && (
    <option value="keep">الاحتفاظ بالمدة الحالية</option>
  )}
  <option value="0">إعلان عادي مجاني</option>
  <option value="7">مميز لمدة 7 أيام</option>
  <option value="15">مميز لمدة 15 يومًا</option>
  <option value="30">مميز لمدة 30 يومًا</option>
</select>

    <label className="upload-label">
  📸 إضافة صور العقار
  <input
    name="images"
    type="file"
    accept="image/*"
    multiple
    onChange={async (e) => {
      const files = Array.from(e.target.files || [])
      if (!files.length) return

      const remaining = 1000 - previewImages.length

      if (remaining <= 0) {
        alert('وصلت للحد الأقصى وهو 1000 صورة')
        e.target.value = ''
        return
      }

      const selectedFiles = files.slice(0, remaining)
      const images = await readImages(selectedFiles)

      setPreviewImages(prev => [...prev, ...images])

      e.target.value = ''
    }}
  />
</label>
{previewImages.length > 0 && (
  <div style={{
    display: 'flex',
    flexWrap: 'wrap',
    gap: '10px',
    margin: '15px 0'
  }}>
   {previewImages.map((img, index) => (
  <div key={index} style={{ textAlign: 'center' }}>
    <img
      src={img}
      alt={`معاينة الصورة ${index + 1}`}
      style={{
        width: '100px',
        height: '100px',
        objectFit: 'cover',
        borderRadius: '10px',
        border: '2px solid #c9a44c'
      }}
    />

    {index === 0 && <p>الصورة الرئيسية</p>}

    <button
      type="button"
      onClick={() => {
        setPreviewImages(previewImages.filter((_, i) => i !== index))
      }}
    >
      حذف
    </button>

    {index !== 0 && (
      <button
        type="button"
        onClick={() => {
          const updated = [...previewImages]
          const selectedImage = updated.splice(index, 1)[0]
          updated.unshift(selectedImage)
          setPreviewImages(updated)
        }}
      >
        اجعلها الرئيسية
      </button>
    )}
  </div>
))}
  </div>
)}
<label className="upload-label" style={{ marginTop: '15px' }}>
  🎥 أضف فيديو للإعلان (اختياري)
  <input
    type="file"
    accept="video/mp4,video/webm,video/quicktime"
    onChange={(e) => {
      const file = e.target.files?.[0]
      if (!file) return

      if (file.size > 50 * 1024 * 1024) {
        alert('حجم الفيديو يجب ألا يتجاوز 50 ميجابايت')
        e.target.value = ''
        setSelectedVideo(null)
        return
      }

      if (!file.type.startsWith('video/')) {
        alert('من فضلك اختر ملف فيديو صحيح')
        e.target.value = ''
        return
      }

      setSelectedVideo(file)
      setRemoveExistingVideo(false)
    }}
  />
</label>

{selectedVideo && (
  <div style={{ margin: '10px 0', color: '#d5ad55' }}>
    تم اختيار الفيديو: {selectedVideo.name}
    <button
      type="button"
      onClick={() => setSelectedVideo(null)}
    >
      إلغاء الفيديو
    </button>
  </div>
)}
      <textarea
  name="description"
  placeholder="وصف العقار"
  defaultValue={editingProperty?.description || ''}
/>

    <button type="submit" disabled={isSubmitting}>
  {isSubmitting
    ? selectedVideo
      ? `🎥 جاري رفع الفيديو... ${videoUploadProgress}%`
      : '⏳ جاري النشر...'
    : editingProperty
      ? 'حفظ التعديلات'
      : formPropertyType.startsWith('أرض')
        ? 'نشر الأرض'
        : 'نشر العقار'}
</button>
      <button
  type="button"
  onClick={() => {
    setShowAddForm(false)
    setPreviewImages([])
    setSelectedVideo(null)
    setRemoveExistingVideo(false)
    setEditingProperty(null)
}}
>
  إلغاء
</button>
    </form>
  </div>
)}
{showAuthForm && (
  <div className="add-form">
    <h2>
  {isRecovery
    ? 'تعيين كلمة مرور جديدة'
    : authMode === 'login'
      ? 'تسجيل الدخول'
      : 'إنشاء حساب جديد'}
</h2>

    {authMode === 'signup' && (
  <input
    type="text"
    placeholder="الاسم بالكامل"
    value={fullName}
    onChange={(e) => setFullName(e.target.value)}
  />
)}

    <input
  type="email"
  placeholder="البريد الإلكتروني (Gmail)"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>

  
{!isRecovery && (
  <input
    type="password"
    placeholder="كلمة المرور (6 أحرف على الأقل)"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
  />
)}

{isRecovery && (
  <>
    <h3>تعيين كلمة مرور جديدة</h3>
    <input
      type="password"
      placeholder="كلمة المرور الجديدة"
      value={newPassword}
      onChange={(e) => setNewPassword(e.target.value)}
    />

    <button
      type="button"
      onClick={async () => {
        if (newPassword.length < 6) {
          alert('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
          return
        }

        const { error } = await supabase.auth.updateUser({
          password: newPassword
        })

        if (error) {
          alert('تعذر تغيير كلمة المرور: ' + error.message)
          return
        }

        setIsRecovery(false)
        setNewPassword('')
        setPassword('')
        setShowAuthForm(false)
        alert('تم تغيير كلمة المرور بنجاح')
      }}
    >
      حفظ كلمة المرور الجديدة
    </button>
  </>
)}

{!isRecovery && authMode === 'login' && (
  <button
    type="button"
    onClick={async () => {
      if (!email.trim() || !email.includes('@')) {
        alert('اكتب بريدك الإلكتروني أولاً')
        return
      }

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        { redirectTo: window.location.origin }
      )

      if (error) {
        alert('تعذر إرسال رابط الاستعادة: ' + error.message)
      } else {
        alert('تم إرسال رابط تغيير كلمة المرور إلى Gmail')
      }
    }}
    style={{
      background: 'transparent',
      color: '#c9a24b',
      border: 'none',
      cursor: 'pointer'
    }}
  >
    هل نسيت كلمة المرور؟
  </button>
)}

{!isRecovery && (
  <button onClick={handleAuth}>
    {authMode === 'signup' ? 'إنشاء الحساب' : 'تسجيل الدخول'}
  </button>
)}
    <button
      onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
    >
      {authMode === 'login' ? 'إنشاء حساب جديد' : 'لدي حساب بالفعل'}
    </button>

    <button onClick={() => setShowAuthForm(false)}>إلغاء</button>
  </div>
)}
       <div className="hero-content hero-content-new">
  <div className="hero-badge">
    <span>✦</span> منصة العقارات المصرية
  </div>

  <h1>
    اعثر على عقارك
    <br />
    <span>المناسب مع ديار</span>
  </h1>

  <p>
    اكتشف فرص البيع والإيجار في جميع محافظات مصر،
    واختر المكان الذي تبدأ فيه حكايتك الجديدة.
  </p>

  <div className="hero-search-new">
    <span className="hero-search-icon">⌕</span>

    <input
      value={search}
      onChange={e => setSearch(e.target.value)}
      placeholder="ابحث باسم العقار أو المحافظة أو المنطقة..."
    />

    <button
      onClick={() =>
        document.getElementById('properties')?.scrollIntoView({
          behavior: 'smooth'
        })
      }
    >
      ابحث الآن
    </button>
  </div>

  <div className="hero-quick-actions">
    <span>ابدأ البحث:</span>

    <button onClick={() => {
      setPurpose('بيع')
      document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' })
    }}>
      عقارات للبيع
    </button>

    <button onClick={() => {
      setPurpose('إيجار')
      document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' })
    }}>
      عقارات للإيجار
    </button>

    <button onClick={() => {
      setPurpose('الكل')
      setSelected('كل المحافظات')
      document.getElementById('properties')?.scrollIntoView({ behavior: 'smooth' })
    }}>
      كل العقارات
    </button>
  </div>

  <div className="hero-slogan">
    عقارك يبدأ من هنا
  </div>
</div>
        
      </section>

      <section className="map-section" id="map">
        <div className="section-heading">
         <div className="property-section-switcher">
  {['عقار', 'أرض'].map(x => (
    <button
      key={x}
      className={propertySection === x ? 'active' : ''}
      onClick={() => {
        setPropertySection(x)
        setPurpose('الكل')
        setShowFavorites(false)
        setShowMyProperties(false)
      }}
    >
      {x === 'عقار' ? '🏠 العقارات' : '🌳 الأراضي'}
    </button>
  ))}
</div>
          <div>
            <span className="eyebrow">اكتشف مصر</span>
            <h2>اختار محافظتك</h2>
            <p>{propertySection === 'أرض' ? 'حدد المحافظة لمشاهدة الأراضي المتاحة فيها' : 'حدد المحافظة لمشاهدة العقارات المتاحة فيها'}</p>
          </div>
        </div>

        <div className="map-layout">
          <div className="egypt-map">
     


<div style={{
  position: 'relative',
  width: '100%',
  maxWidth: '360px',
  margin: '0 auto'
}}>
  <img
    src="/egypt-map.png"
    alt="خريطة مصر"
    style={{
      display: 'block',
      width: '100%',
      height: 'auto'
    }}
  />
</div>
  

  <div style={{
    position: 'absolute',
    top: '22%',
    left: '54%',
    color: '#f0ce78',
    fontWeight: 'bold',
    fontSize: '14px'
  }}>
    القاهرة
  </div>

  

            <span>مصر - خريطة توضيحية</span>
          </div>

          <div className="governorate-panel">
            <h3>محافظات مصر</h3>
            <button
              className={selected === 'كل المحافظات' ? 'gov active' : 'gov'}
              onClick={() => setSelected('كل المحافظات')}
            >كل المحافظات</button>
            <div className="governorate-grid">
              {governorates.map(g => (
                <button
                  key={g}
                  className={selected === g ? 'gov active' : 'gov'}
                  onClick={() => {
                    setSelected(g)
                    document.getElementById('properties').scrollIntoView()
                  }}
                >{g}</button>
              ))}
            </div>
          </div>
        </div>
        <p className="selected-governorate">
          المحافظة المختارة: <strong>{selected}</strong>
        </p>
      </section>

      <section className="properties" id="properties">
        <div className="section-heading">
          <div>
            <span className="eyebrow">فرص عقارية</span>
           <h2>{propertySection === 'أرض' ? 'الأراضي المتاحة' : 'العقارات المتاحة'}</h2>
<p>{propertySection === 'أرض' ? 'أراضٍ للبيع والإيجار' : 'عقارات للبيع والإيجار'}</p>
          </div>
          <div className="filters">
            {['الكل', 'بيع', 'إيجار'].map(x =>
              <button key={x}
                className={purpose === x ? 'active' : ''}
                onClick={() => setPurpose(x)}>{x}</button>
            )}
          </div>

          <div className="filters">
            {['متاح', 'تم البيع', 'تم التأجير', 'الكل'].map(x =>
              <button
                key={x}
                className={statusFilter === x ? 'active' : ''}
                onClick={() => setStatusFilter(x)}
              >
                {x}
              </button>
            )}
          </div>
        </div>

        <div style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          margin: '20px 0'
        }}>
          <input
            type="number"
            placeholder="أقل سعر بالجنيه"
            value={minPrice}
            onChange={e => setMinPrice(e.target.value)}
          />

          <input
            type="number"
            placeholder="أعلى سعر بالجنيه"
            value={maxPrice}
            onChange={e => setMaxPrice(e.target.value)}
          />
        </div>

        <div style={{
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          margin: '20px 0'
        }}>
          <input
            type="number"
            placeholder="أقل مساحة بالمتر"
            value={minArea}
            onChange={e => setMinArea(e.target.value)}
          />

          <input
            type="number"
            placeholder="أكبر مساحة بالمتر"
            value={maxArea}
            onChange={e => setMaxArea(e.target.value)}
          />
        </div>

        <button
  type="button"
  onClick={clearFilters}
  style={{
    background: '#c9a24b',
    color: '#17130b',
    padding: '10px 20px',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginBottom: '15px',
    fontWeight: 'bold'
  }}
>
  مسح الفلاتر
</button>

       <select
  value={sortOrder}
  onChange={e => setSortOrder(e.target.value)}
  style={{
    padding: '10px',
    borderRadius: '8px',
    background: '#222',
    color: '#c9a24b',
    border: '1px solid #c9a24b',
    margin: '15px 0'
  }}
>
  <option value="default">الترتيب الافتراضي</option>
  <option value="low">السعر: من الأقل للأعلى</option>
  <option value="high">السعر: من الأعلى للأقل</option>
  <option value="newest">الأحدث نشرًا</option>
</select>
<button
  onClick={() => setShowFavorites(!showFavorites)}
  style={{
    background: showFavorites ? '#c9a24b' : '#222',
    color: showFavorites ? '#17130b' : '#c9a24b',
    padding: '10px 20px',
    border: '1px solid #c9a24b',
    borderRadius: '8px',
    cursor: 'pointer',
    margin: '10px 0'
  }}
>
  {showFavorites
  ? 'عرض كل العقارات'
  : `❤️ المفضلة (${favorites.length})`}
</button>
<p className="results-label">
          {selected === 'كل المحافظات' ? 'كل المحافظات' : selected}
          {' — '}عدد النتائج: {filtered.length}
        </p>

        
{showMyProperties && (
  <div style={{
    width: '100%',
    marginBottom: '25px',
    padding: '20px',
    background: '#211f1b',
    border: '1px solid #c49a49',
    borderRadius: '12px',
    textAlign: 'right'
  }}>
    <h2 style={{ color: '#d5ad55' }}>إعلاناتي</h2>

    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
      gap: '12px',
      marginTop: '15px'
    }}>
      <div>
        <h3 style={{ color: '#fff' }}>
          {allProperties.filter(p => user && p.user_id === user.id).length}
        </h3>
        <p style={{ color: '#d5ad55' }}>إجمالي الإعلانات</p>
      </div>

      <div>
        <h3 style={{ color: '#fff' }}>
          {allProperties.filter(p => user && p.user_id === user.id && (p.status || 'متاح') === 'متاح').length}
        </h3>
        <p style={{ color: '#d5ad55' }}>متاح</p>
      </div>

      <div>
        <h3 style={{ color: '#fff' }}>
          {allProperties.filter(p => user && p.user_id === user.id && p.status === 'تم البيع').length}
        </h3>
        <p style={{ color: '#d5ad55' }}>تم البيع</p>
      </div>

      <div>
        <h3 style={{ color: '#fff' }}>
          {allProperties.filter(p => user && p.user_id === user.id && p.status === 'تم التأجير').length}
        </h3>
        <p style={{ color: '#d5ad55' }}>تم التأجير</p>
      </div>
    </div>
  </div>
)}


<div style={{
  display: 'flex',
  gap: '10px',
  margin: '15px 0',
  flexWrap: 'wrap'
}}>
  <button
    type="button"
    onClick={() => setShowPropertiesMap(false)}
    style={{
      background: !showPropertiesMap ? '#c9a24b' : '#222',
      color: !showPropertiesMap ? '#17130b' : '#c9a24b',
      border: '1px solid #c9a24b',
      padding: '10px 18px',
      borderRadius: '8px',
      cursor: 'pointer'
    }}
  >
    عرض الإعلانات
  </button>

  <button
    type="button"
    onClick={() => setShowPropertiesMap(true)}
    style={{
      background: showPropertiesMap ? '#c9a24b' : '#222',
      color: showPropertiesMap ? '#17130b' : '#c9a24b',
      border: '1px solid #c9a24b',
      padding: '10px 18px',
      borderRadius: '8px',
      cursor: 'pointer'
    }}
  >
    عرض الخريطة
  </button>
</div>

{!showPropertiesMap && (
  <div className="property-grid">

        {sortedProperties.map(p => (
            <article
              className="property-card"
              key={p.id}
             
onClick={async () => {
  setActiveProperty(p)
  setActiveImageIndex(0)

  const newViews = (Number(p.views) || 0) + 1

  const { data, error } = await supabase
    .from('properties')
    .update({ views: newViews })
    .eq('id', p.id)
    .select('views')
    .maybeSingle()

  if (error || !data) {
    console.error('تعذر حفظ المشاهدة:', error?.message)
    return
  }

  setNewProperty(prev =>
    prev.map(item =>
      item.id === p.id
        ? { ...item, views: data.views }
        : item
    )
  )

  setActiveProperty(prev =>
    prev?.id === p.id
      ? { ...prev, views: data.views }
      : prev
  )
}}

              style={{ cursor: 'pointer' }}
            >
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  toggleFavorite(p.id)
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  fontSize: '28px',
                  cursor: 'pointer',
                  color: favorites.includes(p.id) ? 'red' : '#c9a24b',
                  padding: '8px'
                }}
              >
                {favorites.includes(p.id) ? '❤️' : '🤍'}
              </button>
{p.is_featured &&
  (!p.featured_until || new Date(p.featured_until) > new Date()) && (
    <span style={{
      display: 'inline-block',
      background: 'linear-gradient(135deg, #d5ad55, #a77b24)',
      color: '#17130b',
      padding: '6px 14px',
      borderRadius: '20px',
      fontWeight: 'bold',
      fontSize: '13px',
      margin: '5px 0'
    }}>
      ⭐ إعلان مميز
    </span>
)}
              <img
  src={p.image}
  alt={p.title}
  style={{
    opacity: (p.status || 'متاح') === 'متاح' ? 1 : 0.55,
    filter: (p.status || 'متاح') === 'متاح' ? 'none' : 'grayscale(60%)',
    transition: '0.3s'
  }}
/>
              <div className="property-info">
                <span className="property-type">{p.property_type || 'عقار'} · {p.purpose}</span>

<span style={{
  display: 'inline-block',
  marginTop: '8px',
  padding: '5px 12px',
  borderRadius: '20px',
  fontSize: '12px',
  fontWeight: 'bold',
  background: (p.status || 'متاح') === 'متاح'
    ? '#1f6b45'
    : p.status === 'تم البيع'
      ? '#8b3030'
      : '#8a6724',
  color: '#fff'
}}>
  {p.status || 'متاح'}
</span>
                <h3>{p.title}</h3>
                <p>📍 {p.location} - {p.district || ''}</p>
                <div className="property-details">
                  <span>{p.area || 'غير محدد'} {String(p.property_type || 'عقار').startsWith('أرض') ? (p.land_area_unit || 'متر مربع') : 'متر مربع'}</span>
                  {!String(p.property_type || 'عقار').startsWith('أرض') && (
                    <span>{p.rooms || 'غير محدد'} غرف</span>
                  )}
                </div>
               <strong className="property-price">
  {p.price} جنيه
</strong>

{p.whatsapp && (
  <a
    href={`https://wa.me/${String(p.whatsapp).replace(/\D/g, '')}`}
    onClick={(e) => e.stopPropagation()}
    target="_blank"
    rel="noreferrer"
    style={{
      display: 'block',
      background: '#25D366',
      color: '#fff',
      textAlign: 'center',
      padding: '10px',
      borderRadius: '8px',
      textDecoration: 'none',
      marginTop: '12px',
      fontWeight: 'bold'
    }}
  >
    تواصل عبر واتساب
  </a>
)}
{user && (String(p.user_id) === String(user.id) || isAdmin) && (
  <button
onClick={(e) => {
  e.stopPropagation()
  editProperty(p)
}}    style={{
      width: '100%',
      background: '#c49a49',
      color: '#17130b',
      padding: '10px',
      border: 'none',
      borderRadius: '8px',
      marginTop: '10px',
      cursor: 'pointer',
      fontWeight: 'bold'
    }}
  >
    تعديل الإعلان
  </button>
)}
{user && (String(p.user_id) === String(user.id) || isAdmin) && (
  <button
  onClick={(e) => {
  e.stopPropagation()

  const newStatus =
    (p.status || 'متاح') === 'متاح'
      ? (p.purpose === 'بيع' ? 'تم البيع' : 'تم التأجير')
      : 'متاح'

  updatePropertyStatus(p, newStatus)
}}
    style={{
      width: '100%',
      background: '#333',
      color: '#c9a24b',
      padding: '10px',
      border: '1px solid #c9a24b',
      borderRadius: '8px',
      marginTop: '10px',
      cursor: 'pointer'
    }}
  >
    تغيير الحالة ({p.status || 'متاح'})
  </button>
)}

{user && String(p.user_id) === String(user.id) && (
  <button
    onClick={async (e) => {
  e.stopPropagation()
  if (window.confirm('هل أنت متأكد من حذف الإعلان؟')) {
    await deleteProperty(p.id)
  }
}}
    style={{
      width: '100%',
      background: '#b83232',
      color: '#fff',
      padding: '10px',
      border: 'none',
      borderRadius: '8px',
      marginTop: '10px',
      cursor: 'pointer'
    }}
  >
    حذف العقار
  </button>
)}

<p style={{ color: '#c9a24b', marginTop: '12px' }}>
  اضغط لعرض التفاصيل ←
</p>
</div>
</article>
))}
</div>
)}

{showPropertiesMap && (
  <div style={{
    width: '100%',
    height: '600px',
    margin: '20px 0',
    border: '2px solid #c9a24b',
    borderRadius: '14px',
    overflow: 'hidden'
  }}>
    <MapContainer
      center={[26.8206, 30.8025]}
      zoom={6}
      style={{ width: '100%', height: '100%' }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {mapProperties.map(p => {
  const price = Number(p.price) || 0

  const priceLabel = price.toLocaleString('en-US') + ' ج'

  const priceIcon = L.divIcon({
    className: 'diyar-price-marker',
    html: `
      <div style="
        background:#211f1b;
        color:#d5ad55;
        border:2px solid #c9a24b;
        border-radius:8px;
        padding:6px 10px;
        font-weight:bold;
        font-size:13px;
        white-space:nowrap;
        box-shadow:0 3px 8px #0008;
        text-align:center;
      ">${priceLabel}</div>
    `,
    iconSize: [90, 34],
    iconAnchor: [45, 17]
  })

  return (
    <Marker
      key={p.id}
      position={[Number(p.latitude), Number(p.longitude)]}
      icon={priceIcon}
      eventHandlers={{
        click: () => {
          setActiveProperty(p)
          setActiveImageIndex(0)
        }
      }}
    />
  )
})}
       
    </MapContainer>

    {mapProperties.length === 0 && (
      <p style={{
        color: '#c9a24b',
        textAlign: 'center',
        padding: '12px'
      }}>
        لا توجد إعلانات بإحداثيات على الخريطة حاليًا.
      </p>
    )}
  </div>
)}

      </section>
        
{activeProperty && (
 <div
  className="property-modal-overlay"
  onClick={() => setActiveProperty(null)}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      background: 'rgba(0,0,0,0.88)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '12px',
      overflowY: 'auto'
    }}
  >
    <div
  className="property-modal-content"
  onClick={e => e.stopPropagation()}
      style={{
        background: '#211f1b',
        color: '#f7f5ef',
        border: '1px solid #c9a24b',
        borderRadius: '18px',
        width: '100%',
        maxWidth: '850px',
        maxHeight: '95vh',
        overflowY: 'auto',
        padding: '18px',
        boxShadow: '0 15px 60px rgba(0,0,0,0.6)',
        textAlign: 'right'
      }}
    >
      {(() => {
        let images = []

        if (Array.isArray(activeProperty.images)) {
          images = activeProperty.images
        } else if (typeof activeProperty.images === 'string') {
          try {
            const parsed = JSON.parse(activeProperty.images)
            images = Array.isArray(parsed)
              ? parsed
              : [activeProperty.images]
          } catch {
            images = [activeProperty.images]
          }
        }

        if (!images.length && activeProperty.image) {
          images = [activeProperty.image]
        }

        images = images.filter(Boolean)

        const currentIndex = images.length
          ? Math.min(activeImageIndex, images.length - 1)
          : 0

        const phone = (activeProperty.whatsapp || '').replace(/\D/g, '')

        return (
          <>
            {/* رأس النافذة */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '18px'
            }}>
              <strong style={{
                color: '#d5ad55',
                fontSize: '21px'
              }}>
                ديار العاصمة DIYAR CAPITAL
              </strong>

              <button
                type="button"
                onClick={() => setActiveProperty(null)}
                style={{
                  background: '#c9a24b',
                  color: '#171510',
                  border: 0,
                  borderRadius: '9px',
                  padding: '9px 15px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                إغلاق ✕
              </button>
            </div>

            {/* معرض الصور */}
            <div
  className="property-gallery"
  style={{
    background: '#171613',
    borderRadius: '14px',
    padding: '10px',
    border: '1px solid #39352c'
  }}
>
              {images.length > 0 ? (
                <img
                  src={images[currentIndex]}
                  alt={activeProperty.title}
                  style={{
  width: '100%',
  height: '450px',
  objectFit: 'cover',
  borderRadius: '10px',
  display: 'block',
  border: '2px solid #c9a24b',
  boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
}}
                />
              ) : (
                <div style={{
                  height: '250px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#d5ad55'
                }}>
                  لا توجد صور للعقار
                </div>
              )}

              {images.length > 1 && (
                <>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '20px',
                    marginTop: '12px'
                  }}>
                    <button
  type="button"
  onClick={() => setActiveImageIndex(
    (currentIndex - 1 + images.length) % images.length
  )}
  style={{
    background: 'linear-gradient(135deg, #e5bd68, #a77b24)',
    color: '#17130b',
    border: 'none',
    borderRadius: '25px',
    padding: '10px 25px',
    fontWeight: 'bold',
    cursor: 'pointer'
  }}
>
  السابق
</button>

                    <span style={{ color: '#d5ad55' }}>
                      {currentIndex + 1} / {images.length}
                    </span>

                    <button
                      type="button"
                     onClick={() => setActiveImageIndex(
  (currentIndex + 1) % images.length
)}
                    >
                      التالي
                    </button>
                  </div>

                  <div style={{
                    display: 'flex',
                    gap: '9px',
                    overflowX: 'auto',
                    padding: '12px 0'
                  }}>
                    {images.map((img, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setActiveImageIndex(index)}
                        style={{
  padding: '3px',
  border: currentIndex === index
    ? '3px solid #d5ad55'
    : '2px solid #39352c',
  borderRadius: '12px',
  overflow: 'hidden',
  flexShrink: 0,
  background: '#211f1b',
  cursor: 'pointer',
  opacity: currentIndex === index ? 1 : 0.65,
  transition: 'all 0.25s ease',
  boxShadow: currentIndex === index
    ? '0 0 12px rgba(213,173,85,0.35)'
    : 'none'
}}
                      >
                        <img
                          src={img}
                          alt={`صورة ${index + 1}`}
                         style={{
  width: '90px',
  height: '70px',
  objectFit: 'cover',
  display: 'block',
  borderRadius: '8px',
  transition: 'all 0.3s ease'
}}
                        />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* فيديو الإعلان */}
            {activeProperty.video_url && (
              <div style={{
                position: 'relative',
                marginTop: '16px',
                borderRadius: '14px',
                overflow: 'hidden',
                border: '1px solid #80652f',
                background: '#000'
              }}>
                <video
                  src={activeProperty.video_url}
                  controls
                  playsInline
                  preload="metadata"
                  style={{
                    width: '100%',
                    maxHeight: '450px',
                    display: 'block'
                  }}
                />

                {/* شعار ديار الشفاف */}
                <div style={{
                  position: 'absolute',
                  right: '12px',
                  bottom: '48px',
                  opacity: 0.55,
                  pointerEvents: 'none',
                  background: 'rgba(20,18,14,0.25)',
                  padding: '4px 8px',
                  borderRadius: '7px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}>
                  <span style={{
                    color: '#d5ad55',
                    fontWeight: '900'
                  }}>د</span>
                  <span style={{
                    color: '#fff',
                    fontSize: '12px',
                    fontWeight: '800'
                  }}>ديار العاصمة DIYAR CAPITAL</span>
                </div>
              </div>
            )}

            {/* العنوان والسعر */}
            <div style={{
  marginTop: '20px',
  padding: '25px',
  background: 'linear-gradient(145deg, #252117, #171613)',
  border: '1px solid #c9a24b',
  borderRadius: '18px',
  boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
  position: 'relative',
  overflow: 'hidden'
}}>
              <span style={{
                color: '#d5ad55',
                background: '#332b1b',
                padding: '5px 12px',
                borderRadius: '20px',
                fontSize: '13px'
              }}>
                {activeProperty.purpose || 'عقار'}
              </span>

              <h2 style={{
                color: '#fff',
                margin: '15px 0 10px',
                fontSize: '27px',
fontWeight: '800',
lineHeight: '1.5',
letterSpacing: '0.3px'
              }}>
                {activeProperty.title}
              </h2>

              <p style={{ color: '#bbb', marginBottom: '12px' }}>
                📍 {activeProperty.location || 'الموقع غير محدد'}
                {activeProperty.district
                  ? ` - ${activeProperty.district}`
                  : ''}
              </p>

              <div style={{
  color: '#e8c477',
  fontSize: '32px',
  fontWeight: '900',
  marginTop: '12px',
  textShadow: '0 2px 12px rgba(213,173,85,0.25)',
  letterSpacing: '0.5px'
}}>
                {activeProperty.price || 'غير محدد'} جنيه
              </div>

              <div style={{
  marginTop: '15px',
  padding: '15px',
  background: '#302b22',
  border: '1px solid #80652f',
  borderRadius: '12px'
}}>
  <p style={{
    color: '#d5ad55',
    fontWeight: 'bold',
    margin: '0 0 10px'
  }}>
    حالة الإعلان:
  </p>

  {user && (
    String(user.id) === String(activeProperty.user_id) || isAdmin
  ) ? (
    <select
      value={activeProperty.status || 'متاح'}
      onChange={e => {
  console.log('الحالة المختارة:', e.target.value)
  updatePropertyStatus(activeProperty, e.target.value)
}}
      style={{
        width: '100%',
        padding: '13px',
        borderRadius: '9px',
        border: '1px solid #c9a24b',
        background: '#211f1b',
        color: '#e8c477',
        fontSize: '16px',
        fontWeight: 'bold',
        cursor: 'pointer'
      }}
    >
      <option value="متاح">متاح</option>
      {activeProperty.purpose === 'بيع'
        ? <option value="تم البيع">تم البيع</option>
        : <option value="تم التأجير">تم التأجير</option>}
    </select>
  ) : (
    <p style={{ color: '#eee', margin: 0 }}>
      {activeProperty.status || 'متاح'}
    </p>
  )}
</div>
            </div>

            {/* مواصفات الإعلان */}
            <h3 style={{
             color: '#e8c477',
marginTop: '28px',
marginBottom: '15px',
fontSize: '22px',
fontWeight: '800',
paddingBottom: '12px',
borderBottom: '1px solid #80652f'
            }}>
              مواصفات الإعلان
            </h3>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
              gap: '10px',
              marginTop: '12px'
            }}>
              {[
  ['📐 المساحة',
    `${activeProperty.area || 'غير محدد'} ${activeProperty.property_type?.startsWith('أرض') ? (activeProperty.land_area_unit || 'متر مربع') : 'متر'}`
  ],

  ...(!activeProperty.property_type?.startsWith('أرض')
    ? [['🛏️ الغرف', activeProperty.rooms || 'غير محدد']]
    : [
        ['🌳 نوع الأرض', activeProperty.property_type],
        ['📏 عرض الواجهة', activeProperty.land_frontage ? `${activeProperty.land_frontage} متر` : 'غير محدد'],
        ['⛰️ طبيعة الأرض', activeProperty.land_level || 'غير محدد'],
        ['📋 حالة الملكية', activeProperty.land_ownership || 'غير محدد'],
        ['🔌 المرافق', activeProperty.land_facilities?.length ? activeProperty.land_facilities.join('، ') : 'غير محدد']
      ]
  ),

  ['🏙️ المحافظة', activeProperty.location || 'غير محدد'],
['📍 المنطقة', activeProperty.village || activeProperty.district || 'غير محددة'],
  ['🏡 الغرض', activeProperty.purpose || 'غير محدد'],
  ['📌 الحالة', activeProperty.status || 'متاح']
].map(([label, value]) => (
                <div
                  key={label}
                  style={{
                   background: 'linear-gradient(145deg, #302b22, #211f1b)',
border: '1px solid #80652f',
borderRadius: '14px',
padding: '18px 12px',
textAlign: 'center',
boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
transition: 'all 0.25s ease'
                  }}
                >
                  <div style={{
                    color: '#d5ad55',
                    fontWeight: 'bold',
                    marginBottom: '7px'
                  }}>
                    {label}
                  </div>
                  <div>{value}</div>
                </div>
              ))}
            </div>

            {/* بيانات إضافية */}
            {(activeProperty.center ||
              activeProperty.village ||
              activeProperty.address ||
              activeProperty.extra) && (
              <div style={{
              marginTop: '25px',
padding: '22px',
background: 'linear-gradient(145deg, #252117, #171613)',
borderRadius: '16px',
border: '1px solid #80652f',
boxShadow: '0 6px 20px rgba(0,0,0,0.25)'
              }}>
               <h3 style={{
  color: '#e8c477',
  fontSize: '21px',
  fontWeight: '800',
  marginTop: 0,
  marginBottom: '18px',
  paddingBottom: '12px',
  borderBottom: '1px solid #80652f'
}}>
  تفاصيل الموقع
</h3>

               {activeProperty.center && (
  <p style={{
    color: '#eee',
    background: '#302b22',
    padding: '12px 15px',
    borderRadius: '10px',
    borderRight: '3px solid #d5ad55',
    margin: '10px 0'
  }}>
    المركز: {activeProperty.center}
  </p>
)}

               {activeProperty.village && (
  <p style={{
    color: '#eee',
    background: '#302b22',
    padding: '12px 15px',
    borderRadius: '10px',
    borderRight: '3px solid #d5ad55',
    margin: '10px 0'
  }}>
    القرية: {activeProperty.village}
  </p>
)}

               {activeProperty.address && (
  <p style={{
    color: '#eee',
    background: '#302b22',
    padding: '12px 15px',
    borderRadius: '10px',
    borderRight: '3px solid #d5ad55',
    margin: '10px 0'
  }}>
    العنوان التفصيلي: {activeProperty.address}
  </p>
)}

                {activeProperty.extra && (
                  <p>تفاصيل إضافية: {activeProperty.extra}</p>
                )}
              </div>
            )}

            {/* وصف العقار */}
<div style={{
  marginTop: '25px',
  padding: '24px',
  background: 'linear-gradient(145deg, #252117, #171613)',
  borderRadius: '17px',
  border: '1px solid #80652f',
  boxShadow: '0 8px 25px rgba(0,0,0,0.25)'
}}>
  <h3 style={{
    color: '#e8c477',
    fontSize: '22px',
    fontWeight: '800',
    marginTop: 0,
    marginBottom: '18px',
    paddingBottom: '12px',
    borderBottom: '1px solid #80652f'
  }}>
    📝 وصف الإعلان
  </h3>

  <p style={{
    lineHeight: '2.2',
    color: '#eee',
    whiteSpace: 'pre-wrap',
    fontSize: '16px',
    background: '#211f1b',
    padding: '17px',
    borderRadius: '12px',
    borderRight: '3px solid #d5ad55',
    margin: 0
  }}>
    {activeProperty.description || 'لا يوجد وصف إضافي للعقار.'}
  </p>

  <div style={{
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: '12px',
    marginTop: '18px',
    color: '#d5ad55',
    fontSize: '14px'
  }}>
    <span>
      📅 تاريخ النشر: {activeProperty.date || 'غير محدد'}
    </span>

    <span>
      👁 عدد المشاهدات: {activeProperty.views || 0}
    </span>
  </div>
</div>
{/* الخريطة */}
{activeProperty.latitude != null &&
 activeProperty.longitude != null && (
  <div style={{
    marginTop: '25px',
    padding: '20px',
    background: 'linear-gradient(145deg, #252117, #171613)',
    border: '1px solid #80652f',
    borderRadius: '17px',
    boxShadow: '0 8px 25px rgba(0,0,0,0.25)'
  }}>
    <h3 style={{
      color: '#e8c477',
      fontSize: '21px',
      fontWeight: '800',
      marginTop: 0,
      marginBottom: '16px',
      paddingBottom: '12px',
      borderBottom: '1px solid #80652f'
    }}>
      📍 موقع الإعلان على الخريطة
    </h3>

    <div style={{
      overflow: 'hidden',
      borderRadius: '13px',
      border: '2px solid #c9a24b',
      boxShadow: '0 5px 20px rgba(0,0,0,0.4)'
    }}>
      <MapContainer
        key={`${activeProperty.id}-${activeProperty.latitude}-${activeProperty.longitude}`}
        center={[
          Number(activeProperty.latitude),
          Number(activeProperty.longitude)
        ]}
        zoom={15}
        scrollWheelZoom={false}
        style={{
          height: '300px',
          width: '100%'
        }}
      >
       <TileLayer
  attribution='Tiles &copy; Esri'
  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
/>

        <CircleMarker
          center={[
            Number(activeProperty.latitude),
            Number(activeProperty.longitude)
          ]}
          radius={10}
          pathOptions={{
            color: '#c9a24b',
            fillColor: '#d5ad55',
            fillOpacity: 1,
            weight: 3
          }}
        />
      </MapContainer>
    </div>
  </div>
)}

            {/* التقييمات */}
<div style={{
  marginTop: '25px',
  padding: '24px',
  background: 'linear-gradient(145deg, #252117, #171613)',
  border: '1px solid #80652f',
  borderRadius: '17px',
  boxShadow: '0 8px 25px rgba(0,0,0,0.25)'
}}>
  <h3 style={{
    color: '#e8c477',
    fontSize: '22px',
    fontWeight: '800',
    marginTop: 0,
    marginBottom: '20px',
    paddingBottom: '12px',
    borderBottom: '1px solid #80652f'
  }}>
    ⭐ تقييم العقار
  </h3>

  <div style={{
    background: '#211f1b',
    padding: '18px',
    borderRadius: '13px',
    textAlign: 'center',
    border: '1px solid #51452b'
  }}>
    <div style={{
      fontSize: '32px',
      color: '#ffc107',
      letterSpacing: '4px'
    }}>
      {'★'.repeat(Math.max(0, Math.min(5, Math.round(averageRating))))}
      {'☆'.repeat(5 - Math.max(0, Math.min(5, Math.round(averageRating))))}
    </div>

    <p style={{
      color: '#e8c477',
      fontSize: '17px',
      fontWeight: 'bold',
      margin: '10px 0'
    }}>
      متوسط التقييم: {averageRating} من 5
    </p>

    <p style={{ color: '#aaa', margin: 0 }}>
      عدد التقييمات: {reviewsCount}
    </p>
  </div>

  <p style={{
    color: '#eee',
    marginTop: '22px',
    fontWeight: 'bold'
  }}>
    قيّم العقار:
  </p>

  <div style={{ display: 'flex', gap: '5px' }}>
    {[1, 2, 3, 4, 5].map(star => (
      <button
        key={star}
        type="button"
        onClick={() => setReviewRating(star)}
        style={{
          background: '#302b22',
          border: '1px solid #51452b',
          borderRadius: '9px',
          color: star <= reviewRating ? '#ffc107' : '#777',
          fontSize: '30px',
          width: '48px',
          height: '48px',
          cursor: 'pointer',
          transition: 'all 0.2s ease'
        }}
      >
        ★
      </button>
    ))}
  </div>

  <button
    type="button"
    onClick={saveReview}
    disabled={loadingReviews || reviewRating === 0}
    style={{
      display: 'block',
      width: '100%',
      background: 'linear-gradient(135deg, #e5bd68, #a77b24)',
      color: '#171510',
      border: 'none',
      borderRadius: '10px',
      padding: '14px 20px',
      cursor: 'pointer',
      marginTop: '18px',
      fontWeight: 'bold',
      fontSize: '16px',
      opacity: loadingReviews || reviewRating === 0 ? 0.5 : 1
    }}
  >
    {loadingReviews ? 'جارٍ التحميل...' : 'حفظ التقييم'}
  </button>
</div>

           {/* أزرار التفاعل */}
<div style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: '14px',
  marginTop: '25px',
  paddingBottom: '75px'
}}>
  <button
    type="button"
    onClick={() => toggleFavorite(activeProperty.id)}
    style={{
      background: 'linear-gradient(145deg, #302b22, #211f1b)',
      color: '#e8c477',
      border: '1px solid #c9a24b',
      borderRadius: '13px',
      padding: '16px 10px',
      cursor: 'pointer',
      fontWeight: 'bold',
      fontSize: '15px',
      boxShadow: '0 5px 15px rgba(0,0,0,0.25)'
    }}
  >
    {favorites.includes(activeProperty.id)
      ? '❤️ إزالة من المفضلة'
      : '🤍 أضف للمفضلة'}
  </button>

  <button
    type="button"
    onClick={async () => {
      const shareUrl =
        `${window.location.origin}${window.location.pathname}?property=${encodeURIComponent(activeProperty.id)}`

      const message =
        `شوف الإعلان ده على ديار 🏡\n\n${activeProperty.title}\nالسعر: ${activeProperty.price} جنيه\n${shareUrl}`

      try {
        if (navigator.share) {
          await navigator.share({
            title: activeProperty.title,
            text: message
          })
        } else {
          await navigator.clipboard.writeText(message)
          alert('تم نسخ تفاصيل العقار')
        }
      } catch (error) {
        if (error.name !== 'AbortError') {
          alert('تعذرت المشاركة')
        }
      }
    }}
    style={{
      background: 'linear-gradient(135deg, #e5bd68, #a77b24)',
      color: '#171510',
      border: 'none',
      borderRadius: '13px',
      padding: '16px 10px',
      cursor: 'pointer',
      fontWeight: 'bold',
      fontSize: '15px',
      boxShadow: '0 5px 15px rgba(0,0,0,0.25)'
    }}
  >
    📤 مشاركة العقار
  </button>
</div>

{/* زر واتساب الثابت */}
{phone && (
  <div style={{
    position: 'sticky',
    bottom: 0,
    zIndex: 5,
    background: 'rgba(33,31,27,0.97)',
    padding: '14px 0',
    borderTop: '1px solid #80652f',
    marginTop: '15px',
    backdropFilter: 'blur(12px)'
  }}>
    <button
      type="button"
      onClick={() => {
        const message =
          `أهلاً، أنا مهتم بالإعلان: ${activeProperty.title}\nالسعر: ${activeProperty.price} جنيه`

        window.open(
          `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
          '_blank'
        )
      }}
      style={{
        width: '100%',
        background: 'linear-gradient(135deg, #20c96b, #128c4a)',
        color: '#fff',
        border: '1px solid #39e982',
        borderRadius: '13px',
        padding: '17px',
        cursor: 'pointer',
        fontWeight: '800',
        fontSize: '17px',
        boxShadow: '0 6px 20px rgba(37,211,102,0.25)',
        transition: 'all 0.25s ease'
      }}
    >
      <span style={{ fontSize: '20px', marginLeft: '8px' }}>💬</span>
      تواصل عبر واتساب
    </button>
  </div>
)}

            <p style={{
              textAlign: 'center',
              color: '#d5ad55',
              marginTop: '25px',
              fontWeight: 'bold'
            }}>
              ديار العاصمة DIYAR CAPITAL - عقارك يبدأ من هنا
            </p>
          </>
        )
      })()}
    </div>
  </div>
)}


      
<footer className="diyar-footer">
  <div className="footer-brand">
    <strong>ديار العاصمة <span>DIYAR CAPITAL</span></strong>
    <p>عقارك يبدأ من هنا</p>
  </div>
  <div className="footer-divider"></div>
  <div className="footer-bottom">
    <span>منصة العقارات المصرية</span>
    <small>© 2027 DIYAR CAPITAL - مصر</small>
  </div>
</footer>

    </div>
  )
}

export default App








