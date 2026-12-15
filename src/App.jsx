
import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import './App.css'
import { supabase } from './supabase'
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

const properties = [
  {
    id: 1,
    title: 'شقة مميزة في القاهرة الجديدة',
    location: 'القاهرة',
    area: 150,
    rooms: 3,
    price: '3,500,000',
    purpose: 'بيع',
    image: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000',
    description: 'شقة سكنية بتصميم عصري ومساحات مريحة، مناسبة للعائلات.',
    extra: 'تشطيب مميز'
  },
  {
    id: 2,
    title: 'فيلا راقية بحديقة خاصة',
    location: 'الجيزة',
    area: 320,
    rooms: 5,
    price: '12,000,000',
    purpose: 'بيع',
    image: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1000',
    description: 'فيلا واسعة بحديقة خاصة وتصميم أنيق.',
    extra: 'حديقة خاصة'
  },
  {
    id: 3,
    title: 'شقة للإيجار بتشطيب فاخر',
    location: 'القاهرة',
    area: 120,
    rooms: 3,
    price: '15,000',
    purpose: 'إيجار',
    image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1000',
    description: 'شقة للإيجار بتصميم داخلي أنيق ومساحة مناسبة.',
    extra: 'تشطيب فاخر'
  }
]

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
 const [user, setUser] = useState(null)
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
  const [statusFilter, setStatusFilter] = useState('متاح')
  const [search, setSearch] = useState('')
  const [minPrice, setMinPrice] = useState('')
const [maxPrice, setMaxPrice] = useState('')
const [minArea, setMinArea] = useState('')
const [maxArea, setMaxArea] = useState('')
const [sortOrder, setSortOrder] = useState('default')
const [favorites, setFavorites] = useState(() => {
  return JSON.parse(localStorage.getItem('diyarFavorites')) || []
})
useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    setUser(session?.user ?? null)

    if (window.location.hash.includes('type=recovery')) {
      setIsRecovery(true)
      setShowAuthForm(true)
    }
  })

  const { data: { subscription } } =
    supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovery(true)
        setShowAuthForm(true)
      }
    })

  return () => subscription.unsubscribe()
}, [])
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
        emailRedirectTo: 'http://localhost:5173/'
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
const [showAddForm, setShowAddForm] = useState(false)

const [newProperty, setNewProperty] = useState(() => {
  return JSON.parse(localStorage.getItem('diyarProperties')) || []
})
const [editingProperty, setEditingProperty] = useState(null)
const [selectedCoordinates, setSelectedCoordinates] = useState(null)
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
        p => !(data || []).some(item => item.id === p.id)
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

          const property = {
            ...record,
            image: imgs[0] || '',
            date: record.created_at
              ? new Date(record.created_at).toLocaleDateString('ar-EG')
              : ''
          }

          setNewProperty(prev => [
            property,
            ...prev.filter(p => p.id !== property.id)
          ])
        }

        if (payload.eventType === 'DELETE') {
          setNewProperty(prev =>
            prev.filter(p => p.id !== payload.old.id)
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
const deleteProperty = async (id) => {
  if (!user) {
    alert('يجب تسجيل الدخول أولاً')
    return
  }

  const { error } = await supabase
    .from('properties')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    alert('تعذر حذف الإعلان: ' + error.message)
    return
  }

  setNewProperty(prev => prev.filter(p => p.id !== id))
}
const toggleFavorite = (id) => {
  setFavorites(prev =>
    prev.includes(id)
      ? prev.filter(item => item !== id)
      : [...prev, id]
  )
}
const editProperty = (property) => {
  if (!user || property.user_id !== user.id) {
    alert('يمكنك تعديل إعلاناتك فقط')
    return
  }

  setActiveProperty(null)
  setEditingProperty(property)
  setShowAddForm(true)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const filtered = allProperties.filter(p =>
  (!showFavorites || favorites.includes(p.id)) &&
  (!showMyProperties || (user?.id && String(p.user_id) === String(user.id))) &&
  (minPrice === '' || Number(p.price) >= Number(minPrice)) &&
  (maxPrice === '' || Number(p.price) <= Number(maxPrice)) &&
  (minArea === '' || Number(p.area) >= Number(minArea)) &&
  (maxArea === '' || Number(p.area) <= Number(maxArea)) &&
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
  if (sortOrder === 'low') return Number(a.price) - Number(b.price)
  if (sortOrder === 'high') return Number(b.price) - Number(a.price)
  if (sortOrder === 'newest') {
    return b.id - a.id
  }
  return 0
})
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
      <div style={{
  padding: '25px 5%',
  background: '#171613',
  borderBottom: '1px solid #c49a49',
  textAlign: 'center'
}}>
  <h2 style={{ color: '#d5ad55', marginBottom: '20px' }}>
    إحصائيات ديار
  </h2>

  <div style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '15px'
  }}>
    {[
      { title: 'إجمالي العقارات', value: totalProperties, icon: '🏘️' },
      { title: 'عقارات للبيع', value: saleProperties, icon: '🏠' },
      { title: 'عقارات للإيجار', value: rentProperties, icon: '🔑' },
      { title: 'العقارات المتاحة', value: availableProperties, icon: '✅' },
      { title: 'إجمالي المشاهدات', value: totalViews, icon: '👁️' }
    ].map((item, index) => (
      <div key={index} style={{
        background: '#24221d',
        border: '1px solid #8f7135',
        borderRadius: '12px',
        padding: '18px 10px'
      }}>
        <div style={{ fontSize: '25px' }}>{item.icon}</div>
        <div style={{
          color: '#d5ad55',
          fontSize: '25px',
          fontWeight: 'bold',
          margin: '8px 0'
        }}>
          {item.value.toLocaleString('ar-EG')}
        </div>
        <div style={{ color: '#fff', fontSize: '14px' }}>
          {item.title}
        </div>
      </div>
    ))}
  </div>
</div>
    {user && (
  <div style={{
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginLeft: 'auto',
    direction: 'rtl'
  }}>
   
<>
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
)}   <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon">د</span>
          <span><strong>ديار</strong><small>DIYAR</small></span>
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
          <a href="#properties">العقارات</a>
          {user && (
  <a
    href="#properties"
    onClick={() => {
      setShowMyProperties(true)
      setShowFavorites(false)
    }}
  >
    عقاراتي
  </a>
)}
        </nav>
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
      style={{
        width: '38px',
        height: '38px',
        borderRadius: '50%',
        objectFit: 'cover'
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
  setShowAddForm(true)
}}
  >
    + أضف عقارك
  </button>
</div>
</header>

      <section className="hero" id="home">
        {showAddForm && (
  <div className="add-form" style={{
    background: '#211f1b',
    color: '#fff',
    padding: '25px',
    margin: '25px auto',
    maxWidth: '600px',
    border: '1px solid #c9a24b',
    borderRadius: '15px'
  }}>
    <h2>{editingProperty ? 'تعديل الإعلان' : 'أضف عقارك إلى ديار'}</h2>

    <form onSubmit={async e => {
     e.preventDefault()

if (!user) {
  setShowAddForm(false)
  setAuthMode('login')
  setShowAuthForm(true)
  alert('يجب تسجيل الدخول أولاً لإضافة عقار')
  return
}

const data = new FormData(e.currentTarget)
const files = data.getAll('images').filter(file => file.size > 0)

const images = previewImages.length
  ? previewImages
  : (files.length
      ? await readImages(files)
      : (editingProperty?.images || (editingProperty?.image ? [editingProperty.image] : [])))
   const property = {
  id: editingProperty ? editingProperty.id : Date.now(),
  user_id: user.id,
  date: editingProperty?.date || new Date().toLocaleDateString('ar-EG'),
  title: data.get('title'),
  location: data.get('location'),
  district: data.get('district'),
  latitude: selectedCoordinates?.[0] ?? editingProperty?.latitude ?? null,
longitude: selectedCoordinates?.[1] ?? editingProperty?.longitude ?? null,
  area: Number(data.get('area')),
  rooms: Number(data.get('rooms')),
  price: data.get('price'),
  whatsapp: '20' + (data.get('whatsapp') || '').replace(/\D/g, '').replace(/^20/, '').replace(/^0/, ''),
  purpose: data.get('purpose'),
  status: data.get('status'),
  images,
  image: images[0] || 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1000',
  description: data.get('description'),
  extra: 'عقار جديد'
}

if (editingProperty) {
  const { data: updatedProperty, error } = await supabase
    .from('properties')
    .update({
      title: property.title,
      location: property.location,
      district: property.district,
      latitude: property.latitude,
longitude: property.longitude,
      price: property.price,
      area: property.area,
      rooms: property.rooms,
      whatsapp: property.whatsapp,
      purpose: property.purpose,
      status: property.status,
      description: property.description,
      images: JSON.stringify(images)
    })
    .eq('id', editingProperty.id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) {
    alert('تعذر تعديل الإعلان: ' + error.message)
    return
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
      location: property.location,
      district: property.district,
      latitude: property.latitude,
longitude: property.longitude,
      price: property.price,
      area: property.area,
      rooms: property.rooms,
      whatsapp: property.whatsapp,
      purpose: property.purpose,
      status: property.status,
      description: property.description,
      images: JSON.stringify(images)
    })
    .select()
    .single()

  if (error) {
    alert('تعذر نشر العقار: ' + error.message)
    return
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
}
      setShowAddForm(false)
      setPreviewImages([])
      e.currentTarget.reset()
    }}>

      <input
  name="title"
  placeholder="عنوان العقار"
  defaultValue={editingProperty?.title || ''}
  required
/>
      <select
  name="location"
  defaultValue={editingProperty?.location || ''}
  required
>
  <option value="">اختر المحافظة</option>
  {governorates.map(gov => (
    <option key={gov} value={gov}>
      {gov}
    </option>
  ))}
</select><input
  name="district"
  placeholder="المنطقة أو المدينة"
  defaultValue={editingProperty?.district || ''}
  required
/>
<div style={{
  margin: '20px 0',
  textAlign: 'right',
  display: 'block',
  width: '100%',
  minHeight: '350px',
  position: 'relative',
  zIndex: 1
}}>
 
<div style={{
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '10px'
}}>
  <h3 style={{ color: '#d5ad55' }}>
    📍 حدد موقع العقار على الخريطة
  </h3>

  <button
    type="button"
    onClick={() => {
      if (!navigator.geolocation) {
        alert('المتصفح لا يدعم تحديد الموقع')
        return
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          setSelectedCoordinates([
            position.coords.latitude,
            position.coords.longitude
          ])
          alert('تم تحديد موقعك بنجاح ✓')
        },
       (error) => {
  alert(
    'خطأ تحديد الموقع: ' +
    error.code +
    '\n' +
    error.message
  )
},
        {
  enableHighAccuracy: false,
  timeout: 30000,
  maximumAge: 60000
}
      )
    }}
    style={{
      background: '#c9a24b',
      color: '#17130b',
      padding: '10px 15px',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontWeight: 'bold'
    }}
  >
    📍 تحديد موقعي تلقائيًا
  </button>
</div>


  <p style={{ color: '#ccc', fontSize: '14px' }}>
    اضغط على مكان العقار في الخريطة لتحديد موقعه.
  </p>

  <MapContainer
    center={
      selectedCoordinates ||
      (editingProperty?.latitude != null && editingProperty?.longitude != null
        ? [
            Number(editingProperty.latitude),
            Number(editingProperty.longitude)
          ]
        : [26.8206, 30.8025])
    }
    zoom={
      selectedCoordinates || editingProperty?.latitude != null ? 14 : 5
    }
    style={{
      height: '300px',
      width: '100%',
      borderRadius: '12px',
      border: '2px solid #c9a24b'
    }}
  >
    <TileLayer
      attribution='&copy; OpenStreetMap'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />

    <LocationPicker
      position={
        selectedCoordinates ||
        (editingProperty?.latitude != null && editingProperty?.longitude != null
          ? [
              Number(editingProperty.latitude),
              Number(editingProperty.longitude)
            ]
          : null)
      }
      onSelect={setSelectedCoordinates}
    />
  </MapContainer>

  {selectedCoordinates && (
    <p style={{ color: '#d5ad55', fontSize: '13px' }}>
      تم تحديد موقع العقار على الخريطة ✓
    </p>
  )}
</div>
     <input
  name="area"
  type="number"
  placeholder="المساحة بالمتر"
  defaultValue={editingProperty?.area || ''}
  required
/>
     <input
  name="rooms"
  type="number"
  placeholder="عدد الغرف"
  defaultValue={editingProperty?.rooms || ''}
  required
/>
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
  pattern="01[0125][0-9]{8}"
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
  <option value="متاح">متاح</option>
  <option value="تم البيع">تم البيع</option>
  <option value="تم التأجير">تم التأجير</option>
</select>

      <label className="upload-label">
  📸 أضف صور العقار
 <input
  name="images"
  type="file"
  accept="image/*"
  multiple
  onChange={async (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    const images = await readImages(files)
    setPreviewImages(images)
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
      <textarea
  name="description"
  placeholder="وصف العقار"
  defaultValue={editingProperty?.description || ''}
/>

      <button type="submit">نشر العقار</button>
      <button
  type="button"
  onClick={() => {
    setShowAddForm(false)
    setPreviewImages([])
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
        { redirectTo: 'http://localhost:5173/' }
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
        <div className="hero-content">
          <span className="eyebrow">منصة العقارات المصرية</span>
          <h1>عقارك القادم<br /><span>يبدأ من ديار</span></h1>
          <p>بيع وشراء وإيجار العقارات في جميع محافظات مصر.</p>
          <div className="search-box">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="ابحث عن عقار أو محافظة..."
            />
            <button onClick={() =>
              document.getElementById('properties').scrollIntoView()
            }>ابحث الآن</button>
          </div>
        </div>
        <div className="hero-mark">DIYAR<span>⌂</span></div>
      </section>

      <section className="map-section" id="map">
        <div className="section-heading">
          <div>
            <span className="eyebrow">اكتشف مصر</span>
            <h2>اختار محافظتك</h2>
            <p>حدد المحافظة لمشاهدة العقارات المتاحة فيها</p>
          </div>
        </div>

        <div className="map-layout">
          <div className="egypt-map">
            <svg viewBox="0 0 300 390" role="img"
              aria-label="رسم توضيحي لخريطة مصر">
              <path d="M48 25 L205 25 L211 65 L245 90 L220 125 L234 170 L215 220 L205 275 L180 350 L125 360 L95 310 L80 250 L62 200 L45 150 L30 95 Z"
                fill="#25231e" stroke="#c9a24b" strokeWidth="3"/>
              <path d="M205 25 L260 45 L245 90 L211 65 Z"
                fill="#3c3321" stroke="#c9a24b" strokeWidth="2"/>
              <g fill="#d6b45d" fontSize="12" textAnchor="middle">
                <text x="130" y="55">الدلتا</text>
                <text x="130" y="135">القاهرة</text>
                <text x="130" y="205">الصعيد</text>
                <text x="145" y="310">جنوب مصر</text>
                <text x="237" y="115">سيناء</text>
              </g>
              <g fill="#e4c36f">
                <circle cx="130" cy="120" r="5"/>
                <circle cx="119" cy="65" r="4"/>
                <circle cx="145" cy="225" r="4"/>
                <circle cx="235" cy="110" r="4"/>
              </g>
            </svg>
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
            <h2>العقارات المتاحة</h2>
            <p>عقارات للبيع والإيجار</p>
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
    <h2 style={{ color: '#d5ad55' }}>عقاراتي</h2>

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


<div className="property-grid">

        {sortedProperties.map(p => (
            <article
              className="property-card"
              key={p.id}
             onClick={() => {
  setActiveProperty(p)
  setActiveImageIndex(0)

  setNewProperty(prev =>
    prev.map(item =>
      item.id === p.id
        ? { ...item, views: (item.views || 0) + 1 }
        : item
    )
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
                <span className="property-type">{p.purpose}</span>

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
                  <span>{p.area} متر</span>
                  <span>{p.rooms} غرف</span>
                </div>
               <strong className="property-price">
  {p.price} جنيه
</strong>

<a
  href={`https://wa.me/${(p.whatsapp || '').replace(/\D/g, '')}`}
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
{user && p.user_id === user.id && (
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
{user && p.user_id === user.id && (
  <button
   onClick={(e) => {
  e.stopPropagation()
      const newStatus =
        (p.status || 'متاح') === 'متاح'
          ? (p.purpose === 'بيع' ? 'تم البيع' : 'تم التأجير')
          : 'متاح'

      setNewProperty(prev =>
        prev.map(item =>
          item.id === p.id
            ? { ...item, status: newStatus }
            : item
        )
      )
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

{user && p.user_id === user.id && (
  <button
    onClick={() => {
      if (window.confirm('هل أنت متأكد من حذف العقار؟')) {
        deleteProperty(p.id)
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
      </section>

      {activeProperty && (
        <div
          onClick={() => setActiveProperty(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#211f1b',
              color: '#fff',
              border: '1px solid #c9a24b',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '600px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '18px'
            }}
          >
            <button
              onClick={() => setActiveProperty(null)}
              style={{
                float: 'left',
                background: '#c9a24b',
                color: '#171510',
                border: 0,
                borderRadius: '8px',
                padding: '8px 14px',
                cursor: 'pointer'
              }}
            >إغلاق ✕</button>

           <div style={{ marginTop: '18px' }}>
  {(() => {
   let images = []

if (Array.isArray(activeProperty.images)) {
  images = activeProperty.images
} else if (typeof activeProperty.images === 'string') {
  try {
    const parsed = JSON.parse(activeProperty.images)
    images = Array.isArray(parsed) ? parsed : [activeProperty.images]
  } catch {
    images = [activeProperty.images]
  }
}

if (images.length === 0 && activeProperty.image) {
  images = [activeProperty.image]
}

images = images.filter(Boolean)

    return (
      <>
        <img
          src={images[activeImageIndex]}
          alt={activeProperty.title}
          style={{
            width: '100%',
            height: '260px',
            objectFit: 'cover',
            borderRadius: '12px'
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginTop: '12px' }}>
          <button
            type="button"
            onClick={() => setActiveImageIndex((activeImageIndex - 1 + images.length) % images.length)}
            disabled={images.length <= 1}
          >
            السابق
          </button>

          <span>{activeImageIndex + 1} / {images.length}</span>

          <button
            type="button"
            onClick={() => setActiveImageIndex((activeImageIndex + 1) % images.length)}
            disabled={images.length <= 1}
          >
            التالي
          </button>
        </div>
        {images.length > 1 && (
  <div style={{
    display: 'flex',
    gap: '10px',
    overflowX: 'auto',
    padding: '12px 0',
    justifyContent: 'center'
  }}>
    {images.map((img, index) => (
      <button
        key={index}
        type="button"
        onClick={() => setActiveImageIndex(index)}
        style={{
          padding: 0,
          border: activeImageIndex === index
            ? '3px solid #d5ad55'
            : '2px solid #555',
          borderRadius: '9px',
          overflow: 'hidden',
          cursor: 'pointer',
          flexShrink: 0,
          background: '#171613'
        }}
      >
        <img
          src={img}
          alt={`صورة العقار ${index + 1}`}
          style={{
            width: '75px',
            height: '65px',
            objectFit: 'cover',
            display: 'block'
          }}
        />
      </button>
    ))}
  </div>
)}
      </>
    )
  })()}
</div>
<div style={{
  marginTop: '20px',
  padding: '18px',
  background: '#171613',
  border: '1px solid #c9a24b',
  borderRadius: '12px',
  textAlign: 'right'
}}>
  <h3 style={{ color: '#d5ad55', marginTop: 0 }}>
    ⭐ تقييم العقار
  </h3>

  <div style={{ fontSize: '24px', color: '#ffc107' }}>
    {'★'.repeat(Math.round(averageRating))}
    {'☆'.repeat(5 - Math.round(averageRating))}
  </div>

  <p>
    متوسط التقييم: {averageRating} من 5
  </p>

  <p>
    عدد التقييمات: {reviewsCount}
  </p>

  <div style={{ marginTop: '12px' }}>
    <p>قيّم العقار:</p>

    {[1, 2, 3, 4, 5].map(star => (
      <button
        key={star}
        type="button"
        onClick={() => setReviewRating(star)}
        style={{
          background: 'transparent',
          border: 'none',
          color: star <= reviewRating ? '#ffc107' : '#777',
          fontSize: '30px',
          cursor: 'pointer'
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
      background: '#c9a24b',
      color: '#171510',
      border: 'none',
      borderRadius: '8px',
      padding: '10px 20px',
      cursor: 'pointer',
      marginTop: '10px'
    }}
  >
    حفظ التقييم
  </button>
</div>
            <span className="eyebrow">{activeProperty.purpose}</span>
            <h2>{activeProperty.title}</h2>
            <button
  onClick={(e) => {
    e.stopPropagation()
    toggleFavorite(activeProperty.id)
  }}
  style={{
    background: 'transparent',
    border: '1px solid #c9a24b',
    borderRadius: '8px',
    padding: '8px 14px',
    cursor: 'pointer',
    color: '#c9a24b',
    marginBottom: '10px'
  }}
>
  {favorites.includes(activeProperty.id)
    ? '❤️ إزالة من المفضلة'
    : '🤍 أضف للمفضلة'}
</button>
            <p>📍 المحافظة: {activeProperty.location}</p>
<p>🏙️ المنطقة: {activeProperty.district || 'غير محددة'}</p>
{activeProperty.latitude != null &&
 activeProperty.longitude != null && (
  <div style={{ margin: '18px 0', textAlign: 'right' }}>
    <h3 style={{ color: '#d5ad55' }}>
      📍 موقع العقار على الخريطة
    </h3>

    <MapContainer
      center={[
        Number(activeProperty.latitude),
        Number(activeProperty.longitude)
      ]}
      zoom={15}
      scrollWheelZoom={false}
      style={{
        height: '260px',
        width: '100%',
        borderRadius: '12px',
        border: '1px solid #c9a24b'
      }}
    >
      <TileLayer
        attribution='&copy; OpenStreetMap'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      <CircleMarker
        center={[
          Number(activeProperty.latitude),
          Number(activeProperty.longitude)
        ]}
        radius={9}
        pathOptions={{
          color: '#c9a24b',
          fillColor: '#c9a24b',
          fillOpacity: 0.9
        }}
      />
    </MapContainer>
  </div>
)}
<p>📱 واتساب: {activeProperty.whatsapp || 'غير متاح'}</p>

<button
  onClick={async (e) => {
    e.stopPropagation()

    const shareUrl = `${window.location.origin}${window.location.pathname}?property=${encodeURIComponent(activeProperty.id)}`

    const message = `شوف العقار ده على ديار 🏡

${activeProperty.title}
المحافظة: ${activeProperty.location}
المنطقة: ${activeProperty.district || 'غير محددة'}
السعر: ${activeProperty.price} جنيه
المساحة: ${activeProperty.area} متر

${shareUrl}

ديارك.. في مكانه الصح`

    try {
      if (navigator.share) {
        await navigator.share({
          title: activeProperty.title,
          text: message
        })
      } else {
        await navigator.clipboard.writeText(message)
        alert('تم نسخ تفاصيل ورابط العقار للمشاركة ❤️')
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        try {
          await navigator.clipboard.writeText(message)
          alert('تم نسخ تفاصيل ورابط العقار للمشاركة ❤️')
        } catch {
          alert('تعذر النسخ، حاول مرة أخرى')
        }
      }
    }
  }}
  style={{
    background: '#c9a24b',
    color: '#17130b',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 16px',
    cursor: 'pointer',
    margin: '10px 0'
  }}
>
  📤 مشاركة العقار
</button>
<button
  onClick={(e) => {
    e.stopPropagation()

    const phone = (activeProperty.whatsapp || '').replace(/\D/g, '')

    if (!phone) {
      alert('رقم واتساب غير متاح لهذا العقار')
      return
    }

    const message = `أهلاً، أنا مهتم بالعقار: ${activeProperty.title}
المحافظة: ${activeProperty.location}
المنطقة: ${activeProperty.district}
السعر: ${activeProperty.price} جنيه`

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(message)}`,
      '_blank'
    )
  }}
  style={{
    background: '#25D366',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 16px',
    cursor: 'pointer',
    margin: '10px 0'
  }}
>
  💬 تواصل عبر واتساب
</button>
            <h2 style={{ color: '#d6b45d' }}>
              {activeProperty.price} جنيه
            </h2>

            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '12px',
              margin: '18px 0'
            }}>
              <span>المساحة: {activeProperty.area} متر</span>
              <span>الغرف: {activeProperty.rooms}</span>
              <span>{activeProperty.extra}</span>
              <span>الحالة: {activeProperty.status || 'متاح'}</span>
            </div>

            <h3>تفاصيل العقار</h3>
            <p>تاريخ النشر: {activeProperty.date || 'غير محدد'}</p>
            <p>{activeProperty.description}</p>
            <p style={{
  color: '#c9a44c',
  fontWeight: 'bold',
  marginTop: '12px'
}}>
  👁 عدد المشاهدات: {activeProperty.views || 0}
</p>
            <a
  href={`https://wa.me/${(activeProperty.whatsapp || '').replace(/\D/g, '')}`}
  target="_blank"
  rel="noreferrer"
  style={{
    display: 'block',
    background: '#25D366',
    color: '#fff',
    textAlign: 'center',
    padding: '12px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontWeight: 'bold',
    marginTop: '15px'
  }}
>
  تواصل مع صاحب العقار عبر واتساب
</a>
            <p style={{ color: '#d6b45d' }}>
              هذا إعلان تجريبي ضمن تصميم النسخة الأولى من ديار.
            </p>
          </div>
        </div>
      )}

      <footer>
        <strong>ديار DIYAR</strong>
        <p>ديارك.. في مكانه الصح</p>
        <small>© 2026 DIYAR - مصر</small>
      </footer>
    </div>
  )
}

export default App
