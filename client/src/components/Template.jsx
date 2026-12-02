import Header from './Header'
import Footer from './Footer'
import Sidebar from './SideBar'
import AlerteRetard from './AlerteRetard'
const Template = ({page="accueil", children, userT}) => <><Header Page={page}/>
<AlerteRetard/>
<div className="childrenwrapper"><Sidebar userT={userT}/>{children}</div>
            <Footer/></>

export default Template
